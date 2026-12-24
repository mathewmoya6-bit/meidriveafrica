-- Enforce school ownership on DIMS compliance child records to prevent cross-school references.
CREATE UNIQUE INDEX IF NOT EXISTS dims_school_branches_id_school_uidx ON public.dims_school_branches(id, school_id);
CREATE UNIQUE INDEX IF NOT EXISTS dims_students_id_school_uidx ON public.dims_students(id, school_id);
CREATE UNIQUE INDEX IF NOT EXISTS dims_lessons_id_school_uidx ON public.dims_lessons(id, school_id);
CREATE UNIQUE INDEX IF NOT EXISTS dims_courses_id_school_uidx ON public.dims_courses(id, school_id);
CREATE UNIQUE INDEX IF NOT EXISTS dims_instructors_id_school_uidx ON public.dims_instructors(id, school_id);
CREATE UNIQUE INDEX IF NOT EXISTS dims_vehicles_id_school_uidx ON public.dims_vehicles(id, school_id);

ALTER TABLE public.dims_attendance DROP CONSTRAINT IF EXISTS dims_attendance_student_id_fkey;
ALTER TABLE public.dims_attendance DROP CONSTRAINT IF EXISTS dims_attendance_branch_id_fkey;
ALTER TABLE public.dims_attendance
  ADD CONSTRAINT dims_attendance_student_school_fkey FOREIGN KEY (student_id, school_id)
    REFERENCES public.dims_students(id, school_id) ON DELETE CASCADE,
  ADD CONSTRAINT dims_attendance_branch_school_fkey FOREIGN KEY (branch_id, school_id)
    REFERENCES public.dims_school_branches(id, school_id) ON DELETE SET NULL (branch_id);

ALTER TABLE public.dims_assessments DROP CONSTRAINT IF EXISTS dims_assessments_student_id_fkey;
ALTER TABLE public.dims_assessments DROP CONSTRAINT IF EXISTS dims_assessments_branch_id_fkey;
ALTER TABLE public.dims_assessments DROP CONSTRAINT IF EXISTS dims_assessments_course_id_fkey;
ALTER TABLE public.dims_assessments DROP CONSTRAINT IF EXISTS dims_assessments_instructor_id_fkey;
ALTER TABLE public.dims_assessments
  ADD CONSTRAINT dims_assessments_student_school_fkey FOREIGN KEY (student_id, school_id)
    REFERENCES public.dims_students(id, school_id) ON DELETE CASCADE,
  ADD CONSTRAINT dims_assessments_branch_school_fkey FOREIGN KEY (branch_id, school_id)
    REFERENCES public.dims_school_branches(id, school_id) ON DELETE SET NULL (branch_id),
  ADD CONSTRAINT dims_assessments_course_school_fkey FOREIGN KEY (course_id, school_id)
    REFERENCES public.dims_courses(id, school_id) ON DELETE SET NULL (course_id),
  ADD CONSTRAINT dims_assessments_instructor_school_fkey FOREIGN KEY (instructor_id, school_id)
    REFERENCES public.dims_instructors(id, school_id) ON DELETE SET NULL (instructor_id);

ALTER TABLE public.dims_vehicle_maintenance DROP CONSTRAINT IF EXISTS dims_vehicle_maintenance_vehicle_id_fkey;
ALTER TABLE public.dims_vehicle_maintenance
  ADD CONSTRAINT dims_vehicle_maintenance_vehicle_school_fkey FOREIGN KEY (vehicle_id, school_id)
    REFERENCES public.dims_vehicles(id, school_id) ON DELETE CASCADE;

ALTER TABLE public.dims_incident_reports DROP CONSTRAINT IF EXISTS dims_incident_reports_branch_id_fkey;
ALTER TABLE public.dims_incident_reports DROP CONSTRAINT IF EXISTS dims_incident_reports_vehicle_id_fkey;
ALTER TABLE public.dims_incident_reports
  ADD CONSTRAINT dims_incident_reports_branch_school_fkey FOREIGN KEY (branch_id, school_id)
    REFERENCES public.dims_school_branches(id, school_id) ON DELETE SET NULL (branch_id),
  ADD CONSTRAINT dims_incident_reports_vehicle_school_fkey FOREIGN KEY (vehicle_id, school_id)
    REFERENCES public.dims_vehicles(id, school_id) ON DELETE SET NULL (vehicle_id);
