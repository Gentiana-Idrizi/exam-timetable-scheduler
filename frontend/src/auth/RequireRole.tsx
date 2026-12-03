import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { homePathFor, useAuth, type Role } from "./AuthContext";
import { t } from "../i18n";

export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return (
      <div className="min-vh-100 d-grid" style={{ placeItems: "center" }}>
        <span className="spinner-border text-maroon" role="status" aria-label={t("Duke u ngarkuar")} />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/hyrja" replace state={{ from: location.pathname + location.search }} />;
  }
  if (!roles.includes(user.role)) {
    return <Navigate to={homePathFor(user.role)} replace />;
  }
  return <>{children}</>;
}
