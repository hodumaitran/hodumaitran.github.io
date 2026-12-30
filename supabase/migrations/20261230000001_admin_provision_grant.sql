-- The provisioning script uses the server-side service_role key to create
-- administrator memberships. Keep client roles read-only.
grant insert on public.admin_users to service_role;
