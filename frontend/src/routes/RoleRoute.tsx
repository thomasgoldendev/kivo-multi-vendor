import { useSession } from "@/lib/auth-client";
import { useAuthStore } from "@/stores/auth.store";
import type { UserRole } from "@/types";
import { Navigate, Outlet } from "react-router-dom";

interface RoleRouteProps {
  allowedRoles: readonly UserRole[];
  redirectTo?: string;
}

export default function RoleRoute({
  allowedRoles,
  redirectTo = "/",
}: RoleRouteProps) {
  const { data: session, isPending } = useSession();
  const storeUser = useAuthStore((state) => state.user);

  const sessionUser = session?.user as
    | { id?: string; role?: UserRole }
    | undefined;
  const isAuthenticated = Boolean(storeUser?.id || sessionUser?.id);
  const role = storeUser?.role ?? sessionUser?.role;

  if (isPending && !isAuthenticated) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Checking access...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!role || !allowedRoles.includes(role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}
