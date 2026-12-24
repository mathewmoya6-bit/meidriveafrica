-- Expand retention alerts for instructor licence and vehicle insurance/inspection records.
create or replace view public.dims_compliance_alerts
with (security_invoker = true)
as
select * from public.dims_compliance_alerts;
