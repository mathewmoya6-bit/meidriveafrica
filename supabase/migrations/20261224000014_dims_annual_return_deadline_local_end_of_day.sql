-- Display annual return deadline at 23:59:59 Africa/Nairobi on 31 January.
-- Alert status becomes overdue only after the due date has elapsed.
create or replace view public.dims_compliance_alerts
with (security_invoker = true)
as
with annual_return_alerts as (
  select s.id as school_id,'annual_return'::text as alert_type,r.id as record_id,
    'Annual NTSA return — ' || extract(year from current_date)::integer::text as title,
    case when r.id is null then 'Annual return has not been started for reporting year ' || extract(year from current_date)::integer::text || '.'
      when r.status in ('submitted','acknowledged') then 'Annual return recorded as ' || r.status || '.'
      else 'Annual return is still ' || coalesce(r.status,'pending') || '.' end as detail,
    (((coalesce(r.due_date,make_date(extract(year from current_date)::integer+1,1,31))+1)::timestamp at time zone 'Africa/Nairobi')-interval '1 second') as due_at,
    case when r.status in ('submitted','acknowledged') then 'completed'
      when current_date>coalesce(r.due_date,make_date(extract(year from current_date)::integer+1,1,31)) then 'overdue'
      when coalesce(r.due_date,make_date(extract(year from current_date)::integer+1,1,31))<=current_date+45 then 'due_soon'
      else 'open' end as alert_status,
    'annual-returns.html'::text as action_path,'dims_annual_returns'::text as source_table
  from public.dims_schools s left join public.dims_annual_returns r
    on r.school_id=s.id and r.reporting_year=extract(year from current_date)::integer
  where s.status not in ('rejected','suspended')
),
fatal_incident_alerts as (
  select i.school_id,'fatal_incident'::text as alert_type,i.id as record_id,
    'Fatal incident — NTSA notification'::text as title,
    'Incident recorded '||to_char(i.incident_at at time zone 'Africa/Nairobi','YYYY-MM-DD HH24:MI')
      ||'; '||case when i.reported_to_ntsa_at is null then 'NTSA notification not recorded.'
        else 'NTSA notification recorded '||to_char(i.reported_to_ntsa_at at time zone 'Africa/Nairobi','YYYY-MM-DD HH24:MI')||'.' end as detail,
    i.incident_at+interval '24 hours' as due_at,
    case when i.reported_to_ntsa_at is not null and i.reported_to_ntsa_at<=i.incident_at+interval '24 hours' then 'completed'
      when i.reported_to_ntsa_at is not null then 'reported_late'
      when now()>i.incident_at+interval '24 hours' then 'overdue'
      when now()>=i.incident_at+interval '18 hours' then 'due_soon' else 'open' end as alert_status,
    'incidents.html'::text as action_path,'dims_incident_reports'::text as source_table
  from public.dims_incident_reports i where coalesce(i.fatalities,0)>0
),
retention_review_alerts as (
  select d.school_id,'retention_review'::text as alert_type,d.id as record_id,
    'Attendance record — retention review'::text as title,
    'Attendance record dated '||d.attendance_date::text||' has reached the two-year minimum retention point. Archive/review only; do not delete automatically.' as detail,
    d.attendance_date+interval '2 years' as due_at,'review_due'::text as alert_status,
    'attendance.html'::text as action_path,'dims_attendance'::text as source_table
  from public.dims_attendance d where d.attendance_date<=current_date-interval '2 years'
  union all
  select a.school_id,'retention_review',a.id,'Internal assessment — retention review',
    'Assessment recorded '||a.assessed_at::date::text||' has reached the two-year minimum retention point. Archive/review only; do not delete automatically.',
    a.assessed_at+interval '2 years','review_due','assessments.html','dims_assessments'
  from public.dims_assessments a where a.assessed_at<=now()-interval '2 years'
  union all
  select m.school_id,'retention_review',m.id,'Vehicle maintenance record — retention review',
    'Maintenance record dated '||m.service_date::text||' has reached the two-year minimum retention point. Archive/review only; do not delete automatically.',
    m.service_date+interval '2 years','review_due','maintenance.html','dims_vehicle_maintenance'
  from public.dims_vehicle_maintenance m where m.service_date<=current_date-interval '2 years'
  union all
  select doc.school_id,'retention_review',doc.id,'School document — retention review',
    'Document uploaded '||doc.created_at::date::text||' has reached the two-year minimum retention point. Archive/review only; do not delete automatically.',
    doc.created_at+interval '2 years','review_due','compliance.html','dims_school_documents'
  from public.dims_school_documents doc where doc.created_at<=now()-interval '2 years'
  union all
  select i.school_id,'retention_review',i.id,'Instructor licence record — retention review',
    'Instructor licence record added '||i.created_at::date::text||' has reached the two-year minimum retention point. Preserve the supporting licence record; do not delete automatically.',
    i.created_at+interval '2 years','review_due','instructors.html','dims_instructors'
  from public.dims_instructors i where i.instructor_licence_number is not null and i.created_at<=now()-interval '2 years'
  union all
  select v.school_id,'retention_review',v.id,'Vehicle insurance / inspection record — retention review',
    'Vehicle insurance or inspection record added '||v.created_at::date::text||' has reached the two-year minimum retention point. Preserve supporting evidence; do not delete automatically.',
    v.created_at+interval '2 years','review_due','fleet.html','dims_vehicles'
  from public.dims_vehicles v
  where (v.insurance_policy_number is not null or v.inspection_certificate_number is not null)
    and v.created_at<=now()-interval '2 years'
)
select * from annual_return_alerts
union all select * from fatal_incident_alerts
union all select * from retention_review_alerts;
