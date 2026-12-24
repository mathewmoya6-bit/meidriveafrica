-- Enforce school-scoped branch/course/lesson references and count only completed yard lessons toward public-road eligibility.
ALTER TABLE public.dims_lessons
  DROP CONSTRAINT IF EXISTS dims_lessons_branch_id_fkey,
  ADD CONSTRAINT dims_lessons_branch_school_fkey
    FOREIGN KEY (branch_id, school_id)
    REFERENCES public.dims_school_branches(id, school_id)
    ON DELETE SET NULL (branch_id),
  ADD CONSTRAINT dims_lessons_course_school_fkey
    FOREIGN KEY (course_id, school_id)
    REFERENCES public.dims_courses(id, school_id)
    ON DELETE SET NULL (course_id);

ALTER TABLE public.dims_attendance
  DROP CONSTRAINT IF EXISTS dims_attendance_lesson_id_fkey,
  ADD CONSTRAINT dims_attendance_lesson_school_fkey
    FOREIGN KEY (lesson_id, school_id)
    REFERENCES public.dims_lessons(id, school_id)
    ON DELETE SET NULL (lesson_id);

CREATE OR REPLACE FUNCTION public.dims_guard_public_road_lesson()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_pdl_number text;
  v_pdl_issue_date date;
  v_pdl_expiry_date date;
  v_yard_minutes integer;
BEGIN
  IF NEW.lesson_type = 'practical' AND NEW.training_environment = 'public_road' THEN
    SELECT pdl_number, pdl_issue_date, pdl_expiry_date
      INTO v_pdl_number, v_pdl_issue_date, v_pdl_expiry_date
    FROM public.dims_students
    WHERE id = NEW.student_id
      AND school_id = NEW.school_id;

    IF v_pdl_number IS NULL OR v_pdl_issue_date IS NULL OR v_pdl_expiry_date IS NULL
       OR v_pdl_issue_date > NEW.lesson_date::date
       OR v_pdl_expiry_date < NEW.lesson_date::date THEN
      RAISE EXCEPTION 'A valid provisional driving licence must be recorded before public-road practical lessons'
        USING ERRCODE = '23514';
    END IF;

    SELECT COALESCE(SUM(a.duration_minutes), 0)::integer
      INTO v_yard_minutes
    FROM public.dims_attendance a
    JOIN public.dims_lessons l
      ON l.id = a.lesson_id
     AND l.school_id = a.school_id
    WHERE a.school_id = NEW.school_id
      AND a.student_id = NEW.student_id
      AND a.lesson_type = 'practical'
      AND a.training_environment = 'training_yard'
      AND a.attendance_status = 'present'
      AND l.lesson_type = 'practical'
      AND l.training_environment = 'training_yard'
      AND l.status = 'completed'
      AND l.lesson_date < NEW.lesson_date;

    IF v_yard_minutes < 240 THEN
      RAISE EXCEPTION 'At least four hours of completed, attended training-yard practical instruction must be recorded before public-road practical lessons'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.dims_guard_public_road_lesson() FROM PUBLIC, anon, authenticated;
