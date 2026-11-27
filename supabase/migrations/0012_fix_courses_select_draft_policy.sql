-- Migration 0012: Ensure courses_select policy explicitly permits course owner to select drafts
-- This enables INSERT ... RETURNING and direct selects on owned draft courses

drop policy if exists courses_select on public.courses;
create policy courses_select on public.courses for select
using (
  (status = 'published' and not admin_locked)
  or teacher_id = (select auth.uid())
  or public.owns_course(id)
  or public.is_enrolled(id)
  or public.is_admin()
);
