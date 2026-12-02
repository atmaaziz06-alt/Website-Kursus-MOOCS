alter table public.profiles
  add column demo_account_id text unique;

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.role is distinct from old.role
      or new.is_active is distinct from old.is_active
      or new.instructor_requested is distinct from old.instructor_requested
      or new.demo_account_id is distinct from old.demo_account_id)
     and (select auth.uid()) is not null and not public.is_admin() then
    raise exception 'Role, status, permintaan pengajar, dan ID demo hanya dapat diubah admin';
  end if;
  return new;
end;
$$;

create or replace function public.lookup_demo_login_account(p_demo_account_id text)
returns table (
  id uuid,
  email text,
  role public.user_role,
  is_active boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select profile.id, auth_user.email::text, profile.role, profile.is_active
  from public.profiles profile
  join auth.users auth_user on auth_user.id = profile.id
  where profile.demo_account_id = p_demo_account_id
  limit 1;
$$;

revoke all on function public.lookup_demo_login_account(text)
from public, anon, authenticated;
grant execute on function public.lookup_demo_login_account(text)
to service_role;
