-- The learner progression view contains student and assessment data.
-- Do not expose the view to anonymous API requests.
revoke all on table public.dims_student_progress from public, anon;
grant select on table public.dims_student_progress to authenticated;
