-- Identify vehicle transmission type to apply the correct dual-control requirements.
ALTER TABLE public.dims_vehicles
  ADD COLUMN IF NOT EXISTS transmission_type text;
ALTER TABLE public.dims_vehicles
  DROP CONSTRAINT IF EXISTS dims_vehicles_transmission_type_check,
  ADD CONSTRAINT dims_vehicles_transmission_type_check
    CHECK (transmission_type IS NULL OR transmission_type IN ('manual','automatic','motorcycle','other'));
