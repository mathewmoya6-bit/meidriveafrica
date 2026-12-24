-- Alert view contains school and incident metadata. Authenticated users only.
revoke all on table public.dims_compliance_alerts from public, anon;
grant select on table public.dims_compliance_alerts to authenticated;
