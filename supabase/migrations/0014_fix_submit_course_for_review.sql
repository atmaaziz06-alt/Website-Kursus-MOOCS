-- Migration 0014: Ensure submit_course_for_review and course_has_reviewable_materials permissions & robust status update

-- Ensure course_has_reviewable_materials correctly checks whether course has reviewable content
create or replace function public.course_has_reviewable_materials(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.modules m
    join public.lessons l on l.module_id = m.id
    where m.course_id = p_course_id
  )
  and not exists (
    select 1
    from public.lessons l
    left join public.lesson_contents lc on lc.lesson_id = l.id
    where l.course_id = p_course_id
      and not coalesce(
        case
          when l.type = 'video' then nullif(trim(lc.video_url), '') is not null or lc.file_path is not null
          when l.type = 'pdf' then lc.file_path is not null
          else nullif(trim(lc.content), '') is not null or lc.file_path is not null
        end,
        false
      )
  );
$$;

-- Allow authenticated users to execute course_has_reviewable_materials if needed internally
grant execute on function public.course_has_reviewable_materials(uuid) to authenticated;

-- Ensure submit_course_for_review works properly and has execute permission
create or replace function public.submit_course_for_review(p_course_id uuid)
returns public.courses
language plpgsql
security definer
set search_path = ''
as $$
declare
  course_row public.courses;
begin
  select * into course_row
  from public.courses
  where id = p_course_id and teacher_id = (select auth.uid())
  for update;

  if not found or course_row.admin_locked then
    raise exception 'Kursus tidak dapat diajukan';
  end if;

  if course_row.status not in ('draft', 'pending_review') then
    raise exception 'Status kursus tidak dapat diajukan';
  end if;

  if coalesce(trim(course_row.description), '') = '' or course_row.thumbnail_path is null then
    raise exception 'Kursus membutuhkan deskripsi dan thumbnail';
  end if;

  if not public.course_has_reviewable_materials(p_course_id) then
    raise exception 'Kursus membutuhkan minimal satu materi dengan isi atau berkas yang valid';
  end if;

  update public.courses
  set status = 'pending_review'
  where id = p_course_id
  returning * into course_row;

  return course_row;
end;
$$;

grant execute on function public.submit_course_for_review(uuid) to authenticated;
