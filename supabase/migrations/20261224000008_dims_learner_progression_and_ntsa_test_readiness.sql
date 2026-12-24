-- DIMS learner progression and NTSA test-readiness reporting.
-- The view is SECURITY INVOKER so source-table RLS remains in force.

alter table public.dims_students
  add column if not exists performance_report_score_percent numeric(5,2);

alter table public.dims_students
  drop constraint if exists dims_students_performance_report_score_percent_check;
alter table public.dims_students
  add constraint dims_students_performance_report_score_percent_check
  check (performance_report_score_percent is null
    or performance_report_score_percent between 0 and 100);

create or replace view public.dims_student_progress
with (security_invoker = true)
as
with attendance_totals as (
  select a.school_id, a.student_id,
    count(*) filter (where a.lesson_type = 'theory'
      and a.attendance_status in ('present','absent')) as theory_sessions,
    count(*) filter (where a.lesson_type = 'theory'
      and a.attendance_status = 'present') as theory_present,
    count(*) filter (where a.lesson_type = 'practical'
      and a.attendance_status in ('present','absent')) as practical_sessions,
    count(*) filter (where a.lesson_type = 'practical'
      and a.attendance_status = 'present') as practical_present,
    coalesce(sum(a.duration_minutes) filter (
      where a.lesson_type = 'practical'
        and a.training_environment = 'training_yard'
        and a.attendance_status = 'present'
        and exists (
          select 1 from public.dims_lessons l
          where l.id = a.lesson_id and l.school_id = a.school_id
            and l.student_id = a.student_id and l.status = 'completed'
        )
    ), 0)::integer as completed_yard_minutes
  from public.dims_attendance a
  group by a.school_id, a.student_id
),
module_progress as (
  select l.school_id, l.student_id,
    count(distinct c.module_order) filter (
      where c.module_order between 1 and 4
        and l.status = 'completed' and l.attendance_status = 'present'
        and exists (
          select 1 from public.dims_attendance a
          where a.lesson_id = l.id and a.student_id = l.student_id
            and a.school_id = l.school_id and a.attendance_status = 'present'
        )
    )::integer as first_four_modules_completed
  from public.dims_lessons l
  join public.dims_courses c on c.id = l.course_id
    and c.school_id = l.school_id and c.status = 'active'
  group by l.school_id, l.student_id
),
assessment_progress as (
  select a.school_id, a.student_id,
    avg(a.score_percent) filter (
      where a.assessment_type in ('module_final_theory','yard_practical',
        'road_practical','internal_final')
    ) as aggregate_internal_score_percent,
    bool_or(a.assessment_type = 'internal_final' and a.passed is true)
      as internal_final_passed
  from public.dims_assessments a
  group by a.school_id, a.student_id
),
base as (
  select s.id as student_id, s.school_id, s.branch_id,
    s.admission_number, s.full_name, s.licence_category,
    s.status as student_status, s.pdl_number, s.pdl_issue_date,
    s.pdl_expiry_date, s.medical_certificate_reference,
    s.medical_certificate_expiry, s.training_completed_at,
    s.performance_report_score_percent,
    coalesce(at.theory_sessions,0) as theory_sessions,
    coalesce(at.theory_present,0) as theory_present,
    case when coalesce(at.theory_sessions,0)>0
      then round(at.theory_present::numeric*100/at.theory_sessions,2)
      else 0 end as theory_attendance_percent,
    coalesce(at.practical_sessions,0) as practical_sessions,
    coalesce(at.practical_present,0) as practical_present,
    case when coalesce(at.practical_sessions,0)>0
      then round(at.practical_present::numeric*100/at.practical_sessions,2)
      else 0 end as practical_attendance_percent,
    coalesce(at.completed_yard_minutes,0) as completed_yard_minutes,
    coalesce(mp.first_four_modules_completed,0) as first_four_modules_completed,
    ap.aggregate_internal_score_percent,
    coalesce(ap.internal_final_passed,false) as internal_final_passed,
    (s.pdl_number is not null and s.pdl_issue_date is not null
      and s.pdl_expiry_date >= current_date
      and s.pdl_issue_date <= current_date) as pdl_valid,
    (s.medical_certificate_reference is not null
      and s.medical_certificate_expiry >= current_date) as medical_certificate_valid
  from public.dims_students s
  left join attendance_totals at on at.school_id=s.school_id and at.student_id=s.id
  left join module_progress mp on mp.school_id=s.school_id and mp.student_id=s.id
  left join assessment_progress ap on ap.school_id=s.school_id and ap.student_id=s.id
)
select b.*,
  (b.first_four_modules_completed=4 and b.completed_yard_minutes>=240)
    as pdl_application_training_ready,
  b.pdl_valid as public_road_training_ready,
  (b.student_status='active'
    and b.theory_sessions>0 and b.theory_attendance_percent>=90
    and b.practical_sessions>0 and b.practical_attendance_percent>=100
    and b.first_four_modules_completed=4 and b.completed_yard_minutes>=240
    and b.pdl_valid and b.medical_certificate_valid
    and b.training_completed_at is not null
    and b.aggregate_internal_score_percent>=70 and b.internal_final_passed
    and b.performance_report_score_percent>=80) as internal_ntsa_test_ready,
  array_remove(array[
    case when b.student_status<>'active' then 'Learner is not active' end,
    case when b.first_four_modules_completed<4 then 'Complete curriculum units 1–4' end,
    case when b.completed_yard_minutes<240 then 'Complete at least 4 hours of training-yard practice' end,
    case when b.theory_sessions=0 or b.theory_attendance_percent<90 then 'Meet at least 90% theory attendance' end,
    case when b.practical_sessions=0 or b.practical_attendance_percent<100 then 'Meet 100% practical attendance' end,
    case when not b.pdl_valid then 'Record a valid PDL before public-road training / test application' end,
    case when not b.medical_certificate_valid then 'Record a valid medical certificate for the NTSA test application' end,
    case when b.training_completed_at is null then 'Record completion of the approved training programme' end,
    case when b.aggregate_internal_score_percent is null or b.aggregate_internal_score_percent<70 then 'Reach at least 70% aggregate internal assessment score' end,
    case when not b.internal_final_passed then 'Pass the internal final assessment' end,
    case when b.performance_report_score_percent is null or b.performance_report_score_percent<80 then 'Record at least 80% performance-report score' end
  ],null) as ntsa_test_readiness_gaps
from base b;
