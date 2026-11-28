-- Migration 0013: Require all published quizzes to be passed before marking an enrollment completed

create or replace function public.try_complete_enrollment(p_course_id uuid, p_student_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  has_remaining_lessons boolean;
  has_unpassed_quizzes boolean;
begin
  select exists (
    select 1
    from public.lessons l
    where l.course_id = p_course_id
      and not exists (
        select 1 from public.lesson_progress lp
        where lp.lesson_id = l.id and lp.student_id = p_student_id
      )
  ) into has_remaining_lessons;

  select exists (
    select 1
    from public.quizzes q
    where q.course_id = p_course_id
      and q.is_published
      and not exists (
        select 1 from public.quiz_attempts qa
        where qa.quiz_id = q.id
          and qa.student_id = p_student_id
          and qa.status = 'submitted'
          and qa.passed
      )
  ) into has_unpassed_quizzes;

  if not has_remaining_lessons and not has_unpassed_quizzes then
    update public.enrollments
    set status = 'completed',
        completed_at = coalesce(completed_at, now())
    where course_id = p_course_id
      and student_id = p_student_id
      and status = 'active';
  end if;
end;
$$;

revoke all on function public.try_complete_enrollment(uuid, uuid) from public, anon, authenticated;

create or replace function public.mark_lesson_complete(p_lesson_id uuid)
returns public.lesson_progress
language plpgsql
security definer
set search_path = ''
as $$
declare
  lesson_row public.lessons;
  progress_row public.lesson_progress;
begin
  select * into lesson_row from public.lessons where id = p_lesson_id;
  if not found or not public.is_enrolled(lesson_row.course_id) then
    raise exception 'Materi tidak tersedia untuk akun ini';
  end if;

  insert into public.lesson_progress (student_id, lesson_id, course_id)
  values ((select auth.uid()), p_lesson_id, lesson_row.course_id)
  on conflict (student_id, lesson_id) do update set completed_at = excluded.completed_at
  returning * into progress_row;

  update public.enrollments set last_lesson_id = p_lesson_id, last_accessed_at = now()
  where course_id = lesson_row.course_id and student_id = (select auth.uid()) and status = 'active';

  perform public.try_complete_enrollment(lesson_row.course_id, (select auth.uid()));

  return progress_row;
end;
$$;

create or replace function public.submit_quiz_attempt(p_attempt_id uuid, p_answers jsonb default '[]'::jsonb)
returns public.quiz_attempts
language plpgsql
security definer
set search_path = ''
as $$
declare
  attempt_row public.quiz_attempts;
  quiz_row public.quizzes;
  total_points numeric;
  earned_points numeric;
begin
  select * into attempt_row from public.quiz_attempts
  where id = p_attempt_id and student_id = (select auth.uid()) for update;
  if not found then raise exception 'Percobaan tidak ditemukan'; end if;
  if attempt_row.status = 'submitted' then return attempt_row; end if;

  select * into quiz_row from public.quizzes where id = attempt_row.quiz_id;
  if jsonb_typeof(p_answers) <> 'array' then raise exception 'Format jawaban tidak valid'; end if;

  if now() <= attempt_row.started_at + make_interval(mins => quiz_row.time_limit_minutes) + interval '30 seconds' then
    insert into public.attempt_answers (attempt_id, question_id, selected_option_id)
    select attempt_row.id, answer.question_id, answer.option_id
    from jsonb_to_recordset(p_answers) as answer(question_id uuid, option_id uuid)
    join public.questions q on q.id = answer.question_id and q.quiz_id = attempt_row.quiz_id
    join public.question_options o on o.id = answer.option_id and o.question_id = answer.question_id
    on conflict (attempt_id, question_id) do update
      set selected_option_id = excluded.selected_option_id, updated_at = now();
  end if;

  update public.attempt_answers aa set is_correct = (k.correct_option_id = aa.selected_option_id)
  from public.question_keys k, public.questions q
  where aa.attempt_id = attempt_row.id and q.id = aa.question_id
    and q.quiz_id = attempt_row.quiz_id and k.question_id = q.id;

  select coalesce(sum(points), 0) into total_points
  from public.questions where quiz_id = attempt_row.quiz_id;
  select coalesce(sum(q.points), 0) into earned_points
  from public.attempt_answers aa join public.questions q on q.id = aa.question_id
  where aa.attempt_id = attempt_row.id and aa.is_correct;

  update public.quiz_attempts set
    status = 'submitted',
    score = case when total_points = 0 then 0 else round(earned_points / total_points * 100, 2) end,
    passed = case when total_points = 0 then false else earned_points / total_points * 100 >= quiz_row.passing_score end,
    submitted_at = now(),
    time_taken_seconds = greatest(0, floor(extract(epoch from (now() - attempt_row.started_at)))::integer)
  where id = attempt_row.id returning * into attempt_row;

  if attempt_row.passed then
    perform public.try_complete_enrollment(quiz_row.course_id, attempt_row.student_id);
  end if;

  return attempt_row;
end;
$$;
