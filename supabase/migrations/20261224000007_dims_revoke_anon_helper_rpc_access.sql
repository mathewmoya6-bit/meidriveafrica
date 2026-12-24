-- Keep DIMS authorization helpers callable by authenticated users for RLS, but not by anonymous clients.
REVOKE ALL ON FUNCTION public.dims_can_manage(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dims_can_manage(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.dims_can_manage_path(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dims_can_manage_path(text) TO authenticated;

REVOKE ALL ON FUNCTION public.dims_can_manage_school(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dims_can_manage_school(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.dims_is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dims_is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.dims_is_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dims_is_member(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.dims_is_reviewer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dims_is_reviewer() TO authenticated;

REVOKE ALL ON FUNCTION public.dims_school_active(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dims_school_active(uuid) TO authenticated;
