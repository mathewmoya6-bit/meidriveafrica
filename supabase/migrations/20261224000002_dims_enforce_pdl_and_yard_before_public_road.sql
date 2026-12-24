-- Require a valid PDL and four hours of attended yard training before public-road practical lessons.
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

    SELECT COALESCE(SUM(duration_minutes), 0)::integer
      INTO v_yard_minutes
    FROM public.dims_attendance
    WHERE school_id = NEW.school_id
      AND student_id = NEW.student_id
      AND lesson_type = 'practical'
      AND training_environment = 'training_yard'
      AND attendance_status = 'present'
      AND attendance_date <= NEW.lesson_date::date;

    IF v_yard_minutes < 240 THEN
      RAISE EXCEPTION 'At least four hours of recorded, attended training-yard practical instruction is required before public-road practical lessons'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS dims_guard_public_road_lesson ON public.dims_lessons;
CREATE TRIGGER dims_guard_public_road_lesson
BEFORE INSERT OR UPDATE OF lesson_type, training_environment, student_id, lesson_date
ON public.dims_lessons
FOR EACH ROW
EXECUTE FUNCTION public.dims_guard_public_road_lesson();

REVOKE ALL ON FUNCTION public.dims_guard_public_road_lesson() FROM PUBLIC, anon, authenticated;
