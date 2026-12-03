import { Link, NavLink } from "react-router-dom";
import { homePathFor, useAuth } from "../auth/AuthContext";
import BrandMark from "./BrandMark";
import LangSwitch from "./LangSwitch";
import { t } from "../i18n";

export default function PublicNavbar() {
  const { user } = useAuth();

  return (
    <nav className="public-nav">
      <div className="container d-flex align-items-center py-3 gap-3">
        <BrandMark />
        <div className="d-none d-md-flex ms-auto gap-1">
          <NavLink className="nav-link px-3" to="/si-funksionon">{t("Si funksionon")}</NavLink>
          <NavLink className="nav-link px-3" to="/algoritmi">{t("Algoritmi DSatur")}</NavLink>
        </div>
        <div className="ms-auto ms-md-3 d-flex align-items-center gap-2">
          <LangSwitch />
          {user ? (
            <Link to={homePathFor(user.role)} className="btn btn-primary btn-sm px-3">
              <i className="bi bi-grid me-2" />{t("Paneli")}
            </Link>
          ) : (
            <Link to="/hyrja" className="btn btn-primary btn-sm px-3">
              <i className="bi bi-person me-2" />{t("Qasja")}
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
