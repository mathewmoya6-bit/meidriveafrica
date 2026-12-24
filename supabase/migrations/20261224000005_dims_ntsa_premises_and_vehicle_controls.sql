-- Add premises inspection controls and training-vehicle equipment evidence.
ALTER TABLE public.dims_school_branches
  ADD COLUMN IF NOT EXISTS male_toilets_available boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS female_toilets_available boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS theory_classrooms_count integer,
  ADD COLUMN IF NOT EXISTS model_town_boards_count integer,
  ADD COLUMN IF NOT EXISTS road_sign_posters_available boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS approved_model_town_design_confirmed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS approved_road_sign_design_confirmed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS training_yard_location text;

ALTER TABLE public.dims_school_branches
  DROP CONSTRAINT IF EXISTS dims_branches_classroom_capacity_check,
  ADD CONSTRAINT dims_branches_classroom_capacity_check CHECK (classroom_capacity IS NULL OR classroom_capacity >= 0),
  DROP CONSTRAINT IF EXISTS dims_branches_classroom_area_check,
  ADD CONSTRAINT dims_branches_classroom_area_check CHECK (classroom_area_sqm IS NULL OR classroom_area_sqm >= 0),
  DROP CONSTRAINT IF EXISTS dims_branches_theory_classrooms_count_check,
  ADD CONSTRAINT dims_branches_theory_classrooms_count_check CHECK (theory_classrooms_count IS NULL OR theory_classrooms_count >= 0),
  DROP CONSTRAINT IF EXISTS dims_branches_model_town_boards_count_check,
  ADD CONSTRAINT dims_branches_model_town_boards_count_check CHECK (model_town_boards_count IS NULL OR model_town_boards_count >= 0);

ALTER TABLE public.dims_vehicles
  ADD COLUMN IF NOT EXISTS dual_control_brakes boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS dual_control_clutch boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS training_vehicle_signage boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS roadworthy_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS vehicle_category_approved boolean NOT NULL DEFAULT false;
