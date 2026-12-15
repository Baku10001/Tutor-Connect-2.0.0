-- Server-only service_role privileges.
--
-- The Phase 2–9 migrations revoke public access and then grant the minimum
-- required privileges to `anon` and `authenticated`. Supabase's `service_role`
-- bypasses Row Level Security, but it still needs table/function privileges.
-- Without these grants the documented `npm run admin:create` bootstrap and any
-- trusted server-side maintenance task fail with SQLSTATE 42501.
--
-- `service_role` is never shipped to the browser. It is used only by local
-- operator scripts and trusted server processes holding the secret key.

grant usage on schema public to service_role;
grant usage on schema private to service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
grant execute on all functions in schema private to service_role;
