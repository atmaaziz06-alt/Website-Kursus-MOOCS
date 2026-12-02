create or replace function public.guard_course_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     and (select auth.uid()) is not null and not public.is_admin()
     and not (
       (new.status in ('draft', 'pending_review') and old.status in ('draft', 'pending_review'))
       or (old.status = 'archived' and new.status = 'pending_review')
     ) then
    raise exception 'Perubahan status ini hanya dapat dilakukan admin';
  end if;
  if new.status = 'pending_review' and old.status is distinct from 'pending_review' then
    if new.description = '' or new.thumbnail_path is null then
      raise exception 'Kursus membutuhkan deskripsi dan thumbnail';
    end if;
    if not public.course_has_reviewable_materials(new.id) then
      raise exception 'Kursus membutuhkan minimal satu materi dengan isi atau berkas yang valid';
    end if;
  end if;
  return new;
end;
$$;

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

  if course_row.status not in ('draft', 'pending_review', 'archived') then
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

create or replace function public.delete_instructor_course(p_course_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  course_row public.courses;
begin
  if not exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'instructor'
      and is_active
  ) then
    raise exception 'Hanya pengajar aktif yang dapat menghapus kursus';
  end if;

  select * into course_row
  from public.courses
  where id = p_course_id and teacher_id = (select auth.uid())
  for update;

  if not found or course_row.admin_locked or course_row.status not in ('draft', 'archived') then
    raise exception 'Kursus ini tidak dapat dihapus';
  end if;

  if exists (select 1 from public.enrollments where course_id = p_course_id)
     or exists (select 1 from public.course_reviews where course_id = p_course_id) then
    raise exception 'Kursus yang memiliki riwayat peserta atau ulasan tidak dapat dihapus. Ajukan kembali atau hubungi admin.';
  end if;

  delete from public.courses where id = p_course_id;
end;
$$;

revoke all on function public.delete_instructor_course(uuid) from public, anon;
grant execute on function public.delete_instructor_course(uuid) to authenticated;
