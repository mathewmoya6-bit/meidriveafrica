-- DIMS NTSA compliance foundation. Additive only; existing operational rows are preserved.
ALTER TABLE public.dims_schools
  ADD COLUMN IF NOT EXISTS legal_entity_type text,
  ADD COLUMN IF NOT EXISTS registration_number text,
  ADD COLUMN IF NOT EXISTS kra_pin text,
  ADD COLUMN IF NOT EXISTS ntsa_school_licence_number text,
  ADD COLUMN IF NOT EXISTS ntsa_school_licence_category text,
  ADD COLUMN IF NOT EXISTS ntsa_licence_issue_date date,
  ADD COLUMN IF NOT EXISTS ntsa_licence_expiry_date date,
  ADD COLUMN IF NOT EXISTS school_manager_name text,
  ADD COLUMN IF NOT EXISTS ntsa_registration_phone text,
  ADD COLUMN IF NOT EXISTS ntsa_registration_phone_confirmed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS regular_working_hours text;

ALTER TABLE public.dims_school_branches
  ADD COLUMN IF NOT EXISTS ntsa_branch_licence_number text,
  ADD COLUMN IF NOT EXISTS ntsa_licence_issue_date date,
  ADD COLUMN IF NOT EXISTS ntsa_licence_expiry_date date,
  ADD COLUMN IF NOT EXISTS premises_agreement_expiry date,
  ADD COLUMN IF NOT EXISTS reception_waiting_area boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS administration_office boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS theory_classroom boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS classroom_capacity integer,
  ADD COLUMN IF NOT EXISTS classroom_area_sqm numeric(8,2),
  ADD COLUMN IF NOT EXISTS separate_sanitary_facilities boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS model_town_board boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS approved_road_sign_materials boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ict_teaching_equipment boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS training_yard_available boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS training_yard_area_acres numeric(8,3);

ALTER TABLE public.dims_instructors
  ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.dims_school_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_head_instructor boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS driving_licence_number text,
  ADD COLUMN IF NOT EXISTS driving_licence_categories text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS driving_licence_issue_date date,
  ADD COLUMN IF NOT EXISTS instructor_test_passed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS kcse_grade text,
  ADD COLUMN IF NOT EXISTS computer_studies_certificate boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS medical_certificate_expiry date,
  ADD COLUMN IF NOT EXISTS last_refresher_training_date date;

ALTER TABLE public.dims_vehicles
  ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.dims_school_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS registered_owner text,
  ADD COLUMN IF NOT EXISTS school_ownership_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS logbook_reference text,
  ADD COLUMN IF NOT EXISTS insurance_policy_number text,
  ADD COLUMN IF NOT EXISTS comprehensive_insurance boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS driving_school_endorsement boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS inspection_certificate_number text,
  ADD COLUMN IF NOT EXISTS inspection_date date,
  ADD COLUMN IF NOT EXISTS training_categories text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS last_maintenance_date date,
  ADD COLUMN IF NOT EXISTS next_maintenance_due date;

ALTER TABLE public.dims_students
  ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.dims_school_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS pdl_number text,
  ADD COLUMN IF NOT EXISTS pdl_issue_date date,
  ADD COLUMN IF NOT EXISTS pdl_expiry_date date,
  ADD COLUMN IF NOT EXISTS medical_certificate_reference text,
  ADD COLUMN IF NOT EXISTS medical_certificate_expiry date,
  ADD COLUMN IF NOT EXISTS training_completed_at date,
  ADD COLUMN IF NOT EXISTS ntsa_test_booking_reference text;

ALTER TABLE public.dims_courses
  ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.dims_school_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS curriculum_code text,
  ADD COLUMN IF NOT EXISTS curriculum_version text,
  ADD COLUMN IF NOT EXISTS module_order integer,
  ADD COLUMN IF NOT EXISTS theory_hours numeric(7,2),
  ADD COLUMN IF NOT EXISTS practical_hours numeric(7,2),
  ADD COLUMN IF NOT EXISTS minimum_theory_attendance_percent numeric(5,2) NOT NULL DEFAULT 90,
  ADD COLUMN IF NOT EXISTS minimum_practical_attendance_percent numeric(5,2) NOT NULL DEFAULT 100;

ALTER TABLE public.dims_lessons
  ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.dims_school_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS curriculum_module_code text,
  ADD COLUMN IF NOT EXISTS training_environment text,
  ADD COLUMN IF NOT EXISTS actual_duration_minutes integer,
  ADD COLUMN IF NOT EXISTS attendance_status text NOT NULL DEFAULT 'scheduled';

ALTER TABLE public.dims_lessons
  DROP CONSTRAINT IF EXISTS dims_lessons_training_environment_check,
  ADD CONSTRAINT dims_lessons_training_environment_check
    CHECK (training_environment IS NULL OR training_environment IN ('classroom','online_theory','training_yard','public_road')),
  DROP CONSTRAINT IF EXISTS dims_lessons_attendance_status_check,
  ADD CONSTRAINT dims_lessons_attendance_status_check
    CHECK (attendance_status IN ('scheduled','present','absent','excused'));

CREATE TABLE IF NOT EXISTS public.dims_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.dims_schools(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.dims_school_branches(id) ON DELETE SET NULL,
  student_id uuid NOT NULL REFERENCES public.dims_students(id) ON DELETE CASCADE,
  lesson_id uuid REFERENCES public.dims_lessons(id) ON DELETE SET NULL,
  attendance_date date NOT NULL,
  lesson_type text NOT NULL CHECK (lesson_type IN ('theory','practical')),
  training_environment text CHECK (training_environment IS NULL OR training_environment IN ('classroom','online_theory','training_yard','public_road')),
  attendance_status text NOT NULL CHECK (attendance_status IN ('present','absent','excused')),
  duration_minutes integer NOT NULL DEFAULT 0 CHECK (duration_minutes >= 0),
  recorded_by uuid,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lesson_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.dims_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.dims_schools(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.dims_school_branches(id) ON DELETE SET NULL,
  student_id uuid NOT NULL REFERENCES public.dims_students(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.dims_courses(id) ON DELETE SET NULL,
  instructor_id uuid REFERENCES public.dims_instructors(id) ON DELETE SET NULL,
  assessment_type text NOT NULL CHECK (assessment_type IN ('continuous_theory','module_final_theory','yard_practical','road_practical','internal_final')),
  curriculum_module_code text,
  training_hours_completed numeric(7,2),
  questions_count integer CHECK (questions_count IS NULL OR questions_count >= 0),
  correct_answers integer CHECK (correct_answers IS NULL OR correct_answers >= 0),
  score_percent numeric(5,2) CHECK (score_percent IS NULL OR (score_percent >= 0 AND score_percent <= 100)),
  pass_threshold_percent numeric(5,2) CHECK (pass_threshold_percent IS NULL OR (pass_threshold_percent >= 0 AND pass_threshold_percent <= 100)),
  passed boolean,
  test_route text,
  assessment_checklist jsonb NOT NULL DEFAULT '{}'::jsonb,
  examiner_notes text,
  assessed_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (questions_count IS NULL OR correct_answers IS NULL OR correct_answers <= questions_count)
);

CREATE TABLE IF NOT EXISTS public.dims_vehicle_maintenance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.dims_schools(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.dims_vehicles(id) ON DELETE CASCADE,
  service_date date NOT NULL,
  maintenance_type text NOT NULL,
  odometer_km integer CHECK (odometer_km IS NULL OR odometer_km >= 0),
  service_provider text,
  next_service_due date,
  document_path text,
  cost_kes numeric(12,2) CHECK (cost_kes IS NULL OR cost_kes >= 0),
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.dims_annual_returns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.dims_schools(id) ON DELETE CASCADE,
  reporting_year integer NOT NULL CHECK (reporting_year >= 2020),
  due_date date NOT NULL,
  submitted_at timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','ready','submitted','acknowledged','overdue')),
  report_path text,
  learner_count integer NOT NULL DEFAULT 0 CHECK (learner_count >= 0),
  instructor_count integer NOT NULL DEFAULT 0 CHECK (instructor_count >= 0),
  vehicle_count integer NOT NULL DEFAULT 0 CHECK (vehicle_count >= 0),
  internal_examination_count integer NOT NULL DEFAULT 0 CHECK (internal_examination_count >= 0),
  ntsa_reference text,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, reporting_year)
);

CREATE TABLE IF NOT EXISTS public.dims_incident_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.dims_schools(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.dims_school_branches(id) ON DELETE SET NULL,
  vehicle_id uuid REFERENCES public.dims_vehicles(id) ON DELETE SET NULL,
  incident_at timestamptz NOT NULL,
  incident_type text NOT NULL CHECK (incident_type IN ('fatal','injury','damage','near_miss','other')),
  description text NOT NULL,
  fatalities integer NOT NULL DEFAULT 0 CHECK (fatalities >= 0),
  injuries integer NOT NULL DEFAULT 0 CHECK (injuries >= 0),
  reported_to_ntsa_at timestamptz,
  ntsa_reference text,
  report_document_path text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','reported','under_review','closed')),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS dims_attendance_school_date_idx ON public.dims_attendance(school_id, attendance_date);
CREATE INDEX IF NOT EXISTS dims_attendance_student_date_idx ON public.dims_attendance(student_id, attendance_date);
CREATE INDEX IF NOT EXISTS dims_assessments_school_student_date_idx ON public.dims_assessments(school_id, student_id, assessed_at);
CREATE INDEX IF NOT EXISTS dims_vehicle_maintenance_vehicle_date_idx ON public.dims_vehicle_maintenance(vehicle_id, service_date DESC);
CREATE INDEX IF NOT EXISTS dims_annual_returns_school_year_idx ON public.dims_annual_returns(school_id, reporting_year DESC);
CREATE INDEX IF NOT EXISTS dims_incident_reports_school_date_idx ON public.dims_incident_reports(school_id, incident_at DESC);

ALTER TABLE public.dims_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dims_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dims_vehicle_maintenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dims_annual_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dims_incident_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS dims_attendance_school_access ON public.dims_attendance;
CREATE POLICY dims_attendance_school_access ON public.dims_attendance FOR ALL TO authenticated
  USING (public.dims_can_manage(school_id) OR public.dims_is_platform_admin() OR public.dims_is_reviewer())
  WITH CHECK (public.dims_can_manage(school_id) AND public.dims_school_active(school_id));
DROP POLICY IF EXISTS dims_assessments_school_access ON public.dims_assessments;
CREATE POLICY dims_assessments_school_access ON public.dims_assessments FOR ALL TO authenticated
  USING (public.dims_can_manage(school_id) OR public.dims_is_platform_admin() OR public.dims_is_reviewer())
  WITH CHECK (public.dims_can_manage(school_id) AND public.dims_school_active(school_id));
DROP POLICY IF EXISTS dims_vehicle_maintenance_school_access ON public.dims_vehicle_maintenance;
CREATE POLICY dims_vehicle_maintenance_school_access ON public.dims_vehicle_maintenance FOR ALL TO authenticated
  USING (public.dims_can_manage(school_id) OR public.dims_is_platform_admin() OR public.dims_is_reviewer())
  WITH CHECK (public.dims_can_manage(school_id) AND public.dims_school_active(school_id));
DROP POLICY IF EXISTS dims_annual_returns_school_access ON public.dims_annual_returns;
CREATE POLICY dims_annual_returns_school_access ON public.dims_annual_returns FOR ALL TO authenticated
  USING (public.dims_can_manage(school_id) OR public.dims_is_platform_admin() OR public.dims_is_reviewer())
  WITH CHECK (public.dims_can_manage(school_id) AND public.dims_school_active(school_id));
DROP POLICY IF EXISTS dims_incident_reports_school_access ON public.dims_incident_reports;
CREATE POLICY dims_incident_reports_school_access ON public.dims_incident_reports FOR ALL TO authenticated
  USING (public.dims_can_manage(school_id) OR public.dims_is_platform_admin() OR public.dims_is_reviewer())
  WITH CHECK (public.dims_can_manage(school_id) AND public.dims_school_active(school_id));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.dims_attendance, public.dims_assessments, public.dims_vehicle_maintenance, public.dims_annual_returns, public.dims_incident_reports TO authenticated;
REVOKE ALL ON public.dims_attendance, public.dims_assessments, public.dims_vehicle_maintenance, public.dims_annual_returns, public.dims_incident_reports FROM anon;

COMMENT ON TABLE public.dims_attendance IS 'Learner attendance register for theory and practical instruction; supports curriculum attendance thresholds and regulatory retention.';
COMMENT ON TABLE public.dims_assessments IS 'Internal theory and practical assessments, including module progress, test routes, checklists and eligibility evidence.';
COMMENT ON TABLE public.dims_vehicle_maintenance IS 'School training vehicle maintenance history and supporting evidence.';
COMMENT ON TABLE public.dims_annual_returns IS 'Annual driving school returns and NTSA acknowledgement tracking.';
COMMENT ON TABLE public.dims_incident_reports IS 'School vehicle incident register, including fatality notification tracking to NTSA.';
