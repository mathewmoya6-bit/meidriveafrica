-- Enforce prescribed continuous-theory assessment cadence and scoring.
CREATE OR REPLACE FUNCTION public.dims_guard_assessment_result()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.assessment_type = 'continuous_theory' THEN
    IF NEW.training_hours_completed IS NULL
       OR NEW.training_hours_completed < 40
       OR mod(NEW.training_hours_completed, 40) <> 0 THEN
      RAISE EXCEPTION 'Continuous theory assessment must be recorded at each 40-hour training milestone'
        USING ERRCODE = '23514';
    END IF;

    IF NEW.questions_count IS NULL OR NEW.questions_count < 50
       OR NEW.correct_answers IS NULL THEN
      RAISE EXCEPTION 'Continuous theory assessment must contain at least 50 questions and record the correct answers'
        USING ERRCODE = '23514';
    END IF;

    NEW.pass_threshold_percent := 70;
    NEW.score_percent := round((NEW.correct_answers::numeric / NEW.questions_count::numeric) * 100, 2);
    NEW.passed := NEW.score_percent >= 70;
  ELSIF NEW.pass_threshold_percent IS NOT NULL AND NEW.score_percent IS NOT NULL THEN
    NEW.passed := NEW.score_percent >= NEW.pass_threshold_percent;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS dims_guard_assessment_result ON public.dims_assessments;
CREATE TRIGGER dims_guard_assessment_result
BEFORE INSERT OR UPDATE OF assessment_type, training_hours_completed, questions_count, correct_answers, score_percent, pass_threshold_percent, passed
ON public.dims_assessments
FOR EACH ROW
EXECUTE FUNCTION public.dims_guard_assessment_result();

REVOKE ALL ON FUNCTION public.dims_guard_assessment_result() FROM PUBLIC, anon, authenticated;
