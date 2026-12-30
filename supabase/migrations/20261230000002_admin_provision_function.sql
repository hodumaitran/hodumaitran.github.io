-- Server-only helper for provisioning memberships on hosted Supabase.
create or replace function public.provision_admin(target_user uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  insert into public.admin_users (user_id)
  values (target_user)
  on conflict (user_id) do nothing;
end;
$$;

revoke execute on function public.provision_admin(uuid) from public, anon, authenticated;
grant execute on function public.provision_admin(uuid) to service_role;
