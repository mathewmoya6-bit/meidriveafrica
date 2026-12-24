# DIMS — Kenya NTSA Compliance Alignment

**Project:** MEI Drive Africa DIMS  
**Reviewed:** 24 December 2026  
**Regulatory baseline:** Traffic (Driving Schools, Driving Instructors and Driving Licences) Rules, 2020 (L.N. No. 28 of 2020), the prescribed curriculum in the Rules, NTSA's 2026 Citizen Service Delivery Charter, and publicly reported NTSA operational enforcement in late 2026.

> This is a product compliance mapping, not a legal opinion or an NTSA approval. The 2020 Rules have a contested legal history: the High Court ordered reconsideration in 2022, Parliament later considered the Rules, and NTSA restored services. On 18 December 2026, a further reported High Court order directed restoration of driving-school, instructor and learner portal services pending an inter partes hearing, with further directions expected in March 2027. DIMS therefore records the 2020 Rules as the published compliance baseline while flagging late-2026 operational conditions for confirmation against the latest court orders and NTSA circulars. Do not treat this dashboard as a legal determination of enforceability.

## 1. Requirements mapped to DIMS

| Area | Compliance control DIMS must support | Evidence / source | DIMS implementation |
|---|---|---|---|
| School licence | Record school licence number, category, issue/expiry dates, conditions and renewal status. Do not represent an unlicensed school as NTSA-approved. | 2020 Rules, Rules 4–6; NTSA 2026 Charter | dims_schools licence fields; pending school approval workflow retained |
| Legal entity / application | Capture registered entity, registration number and KRA PIN; record director/CEO identity evidence without exposing ID numbers in ordinary screens. | NTSA registration notice reported 14 Apr 2026 | dims_schools legal entity fields; secure document workflow required |
| Branch licensing | Each branch must have its own licence and premises; track licence, location, expiry and conditions separately. | 2020 Rules, Rules 9–10 | dims_school_branches branch licence fields |
| Premises / facilities | Capture lease evidence, reception/waiting area, administration office, theory room with at least four seats and one square metre per student, separate men's/women's toilets, model-town board per classroom, approved road-sign posters, ICT equipment and manoeuvring-yard evidence. | 2020 Rules, Rule 7 and First Schedule | dims_school_branches facilities fields; branch editor captures premises/facility checklist |
| Instructors | Keep a register of instructors and copies/verification of valid NTSA instructor licences; the head instructor must also meet the D− secondary-education and computer-studies qualification requirements. Track category competence, underlying driving licence, experience and medical evidence. | 2020 Rules, Rules 8, 16–21 | dims_instructors qualification and branch fields; instructor form now captures licence, category, qualification and medical-expiry details; evidence verification remains |
| Instructor staffing | Baseline 2020 Rule 8 requires a head instructor and at least one other instructor per school. Late-2026 reporting describes a two-instructor minimum per branch. Treat branch-level enforcement as an NTSA operational check pending confirmation of the current circular. | 2020 Rule 8; late-2026 press reports | DIMS should calculate and flag staffing by branch; do not silently treat a press report as a gazetted amendment |
| Training vehicles | Register vehicles by branch and training category; retain annual inspection certificate, comprehensive insurance with school endorsement, roadworthiness, logbook/ownership evidence, maintenance records and applicable dual-control equipment (brakes and clutch for manual vehicles; motorcycles are treated separately). | 2020 Rules, Rules 5, 9, 12 and 24; late-2026 reporting on company ownership | dims_vehicles, dims_vehicle_maintenance; fleet form and maintenance register are available; evidence upload/verification remains |
| Learner eligibility | Record learner identity, category and PDL reference/validity before public-road practical instruction. A medical certificate accompanies the NTSA driving-test application under Rule 30(4); do not treat it as a universal pre-enrolment condition. | 2020 Rules, Rules 27–30 and Fourth Schedule; December 2026 NTSA medical notice/reporting | dims_students PDL/medical fields; student form captures PDL and medical evidence; public-road PDL gate is active |
| Curriculum delivery | Track prescribed curriculum/module, theory and practical sessions, location/environment, instructor, duration and learner progress. | 2020 Rules, Rule 23 and Fourth Schedule | dims_courses, dims_lessons curriculum fields; curriculum module and lesson forms are available |
| Attendance | Maintain an individual attendance register. Curriculum sets a minimum 90% attendance threshold and 100% attendance for practical classes. Online theory requires attendance and assessment records. | 2020 Rules, Fourth Schedule, curriculum sections 1.4.3–1.4.4 | dims_attendance; attendance register form is available; percentage calculations and learner progress UI remain |
| Continuous / internal assessment | Record continuous theory assessments at prescribed intervals, question counts, marks, module tests, practical yard and road tests, defined routes and checklists. Do not present a learner for NTSA testing before required internal passes. | 2020 Rules, Fourth Schedule, sections 1.4.3–1.5 | dims_assessments; assessment form is available; eligibility calculation and test report UI remain |
| Retention / inspection | Preserve required learner attendance, instructor licence, vehicle insurance/maintenance/inspection and internal exam records in secure electronic and paper form. | 2020 Rule 12 | DIMS records and supporting files; retention automation/export still to be built |
| Annual returns | Prepare annual school activity return for the preceding calendar year, with the Rules specifying 31 January submission. | 2020 Rule 12(4) | dims_annual_returns; annual returns register is available; report generation/submission integration remains |
| Fatal vehicle incidents | Record incidents and track notification to NTSA within 24 hours where a school vehicle accident results in a fatality. | 2020 Rule 12(5) | dims_incident_reports; incident register is available; urgent alert workflow remains |
| Display / advertising | Track display of school/branch licence, instructor licences and working hours. Prevent DIMS-generated advertising from promising guaranteed licence success or implying improper access to NTSA services. | 2020 Rules 11 and 13 | Compliance checklist and public-site copy audit still to be built |

## 2. Curriculum controls to encode

The Rules' prescribed curriculum should be loaded from the authoritative current NTSA curriculum version, not invented or hard-coded from generic lesson templates. The 2020 Rules' Fourth Schedule includes these controls:

- At least 90% attendance across lessons; 100% attendance for practical classes.
- Theory continuous assessment after each 40 hours of training; at least 50 multiple-choice questions, with at least 35 correct answers to pass.
- Before PDL issuance, test the learner on the first four units and record at least four hours of manoeuvring-yard practical training, with the prescribed pass evidence.
- No public-road practical training before the learner has a valid PDL.
- Yard training and assessment precede public-road training/testing.
- Internal practical test has yard and on-road components, a defined route and an assessment checklist.
- The schedule describes an 80% performance report threshold and a 70% aggregate internal-test threshold before presentation for NTSA testing.
- Retain learner test records and assessment checklists for three years where the schedule requires it.

DIMS must store the actual curriculum version, module time allocations and assessment thresholds used for each cohort. Any later NTSA circular or curriculum revision must be versioned and effective-dated.

## 3. Database foundation applied on 24 December 2026

An additive Supabase migration added:
- School legal entity, KRA PIN, NTSA school licence, manager and working-hours fields.
- Branch licence, premises and facilities fields, including classroom seating/area, toilets by gender, model-town boards, approved road-sign posters, ICT and manoeuvring-yard location.
- Instructor branch, head-instructor, licence, category, qualification and medical-certificate fields.
- Vehicle branch, ownership, logbook, comprehensive insurance, training endorsement, inspection, roadworthiness, dual-control equipment and maintenance fields.
- Learner branch, PDL and medical-certificate fields.
- Course curriculum/version/module and attendance-threshold fields.
- Lesson curriculum, environment, duration and attendance fields.
- New RLS-protected tables: dims_attendance, dims_assessments, dims_vehicle_maintenance, dims_annual_returns, dims_incident_reports. School-scoped composite foreign keys prevent cross-school references. A database trigger rejects public-road practical lessons without a current PDL and at least four hours of completed, attended training-yard instruction.

Existing school, student, instructor, vehicle, lesson, payment and membership rows were not intentionally changed by this migration. New operational tables have RLS enabled and school-scoped policies.

## 4. Remaining implementation work

1. Complete supporting-document uploads and reviewer verification, including director/CEO identity evidence and branch-specific premises/licence records.
2. Add instructor licence evidence verification and branch staffing readiness calculations.
3. Add vehicle ownership, insurance, inspection evidence review and automated maintenance reminders.
4. Add theory/practical attendance percentage calculations and learner progress summaries.
5. Add curriculum module completion, first-four-unit evidence, assessment checklists, internal-test reports and NTSA test eligibility calculations.
6. Add annual return report generation, scheduled due-date reminders, two-/three-year retention automation and fatal-incident 24-hour alerts.
7. Add secure audit exports and print-ready inspection packs for NTSA inspections.
8. Complete cross-school RLS tests with separate owner, reviewer, platform-admin and unauthorised accounts.
9. Verify current NTSA notices/circulars and approved curriculum directly with NTSA before finalising disputed late-2026 conditions.

## 5. Design safeguards

- Never fabricate an NTSA licence, approval, test result or integration status.
- Keep each branch's licence, staff, vehicles and facilities separately attributable.
- Do not expose director/learner ID numbers or medical documents to unrelated users; use restricted storage and least-privilege access.
- Do not auto-block historical data entry when a requirement changes; apply effective-dated rules and preserve audit history.
- DIMS is a school operations/compliance record system. It is not an NTSA portal and must not claim to issue PDLs, driving licences or certificates of competence.
\n\n## Learner progression and internal test-readiness

The database now exposes `public.dims_student_progress` as a SECURITY INVOKER view, preserving source-table RLS. It reports each learner's overall, theory and practical attendance percentages, attended training-yard minutes, completion of curriculum modules 1–4, valid PDL and medical evidence, aggregate internal assessment score, internal-final pass, training completion date, and missing readiness items.

- PDL application training check: first four curriculum modules recorded as completed and attended, plus at least 240 completed training-yard minutes.
- Public-road practical training: valid PDL recorded; the existing lesson trigger also checks the completed four-hour yard prerequisite.
- Internal school test-readiness checklist: active learner, at least 90% overall attendance, 100% practical attendance, first four modules, four hours of attended yard practice, valid PDL and test medical evidence, recorded training completion, at least 70% aggregate internal score, passed internal final, and at least 80% performance-report score.
- Performance-report score and training completion date are recorded on the student record. These are school-entered evidence fields, not NTSA portal data.
- Readiness is advisory and does not certify NTSA approval or replace the current official test-application workflow. Attendance and curriculum mapping must be accurately configured by each school.

\n\n## Statutory deadline and retention alerts

The compliance dashboard reads `public.dims_compliance_alerts`, a SECURITY INVOKER view with authenticated-only SELECT access. It provides:

- Annual return alert for the current reporting year, with the 31 January following-year deadline when no due date has been entered; submitted/acknowledged returns are marked completed, and the dashboard flags the 45-day lead-in period.
- Fatal-incident notification alert using the incident timestamp plus 24 hours. It identifies open, due-soon (last six hours), overdue, timely-reported and late-reported incidents.
- Two-year retention review for attendance registers, internal assessments, vehicle maintenance records, school documents, instructor licence records, and vehicle insurance/inspection records.
- Retention alerts are review/archive reminders only. DIMS never automatically deletes or overwrites records when the two-year minimum is reached.

The view uses underlying-table RLS. Anonymous access is revoked and authenticated SELECT is granted. The alerts are calculated at query time; no background SMS/email delivery or NTSA portal submission is claimed by this implementation.

