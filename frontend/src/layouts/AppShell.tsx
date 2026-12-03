import { useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import LangSwitch from "../components/LangSwitch";
import { t, locale } from "../i18n";

interface MenuItem {
  to: string;
  label: string;
  icon: string;
  end?: boolean;
  badge?: string;
}

const ADMIN_MENU: { start: MenuItem; items: MenuItem[] } = {
  start: { to: "/admin", label: t("Fillimi"), icon: "bi-graph-up", end: true },
  items: [
    { to: "/admin/te-dhenat", label: t("Të dhënat"), icon: "bi-database-up" },
    { to: "/admin/vizualizimi", label: t("Vizualizimi DSatur"), icon: "bi-diagram-3" },
    { to: "/admin/orari", label: t("Orari i provimeve"), icon: "bi-calendar3" },
    { to: "/admin/publikimi", label: t("Publikimi"), icon: "bi-send-check" },
    { to: "/admin/krahasimi", label: t("Krahasimi i algoritmeve"), icon: "bi-bar-chart-line" },
    { to: "/admin/profili", label: t("Profili im"), icon: "bi-person-circle" },
  ],
};

const STUDENT_MENU: { start: MenuItem; items: MenuItem[] } = {
  start: { to: "/orari", label: t("Fillimi"), icon: "bi-graph-up", end: true },
  items: [
    { to: "/orari", label: t("Orari i provimeve"), icon: "bi-calendar3", end: true },
    { to: "/orari/profili", label: t("Profili im"), icon: "bi-person-circle" },
  ],
};

const ROLE_LABEL = { admin: t("Administrata e fakultetit"), staff: t("Stafi akademik"), student: t("Student") } as const;

function readTheme(): "light" | "dark" {
  try {
    return localStorage.getItem("ets.theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export default function AppShell({ variant }: { variant: "admin" | "student" }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">(readTheme);

  const menu = variant === "admin" ? ADMIN_MENU : STUDENT_MENU;
  const filtered = useMemo(
    () => menu.items.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase())),
    [menu, query],
  );

  useEffect(() => setMobileOpen(false), [location.pathname]);

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
    try {
      localStorage.setItem("ets.theme", theme);
    } catch {
    }
  }, [theme]);

  const today = new Date().toLocaleDateString(locale, { day: "2-digit", month: "2-digit", year: "numeric" });

  function toggleSidebar() {
    if (window.matchMedia("(max-width: 991.98px)").matches) setMobileOpen((v) => !v);
    else setCollapsed((v) => !v);
  }

  function handleLogout() {
    logout();
    navigate("/hyrja");
  }

  if (!user) return null;

  return (
    <div className={`app ${mobileOpen ? "sidebar-open" : ""} ${collapsed ? "sidebar-collapsed" : ""}`}>
      <aside className="sidebar" aria-label={t("Menyja kryesore")}>
        <div className="sidebar__brand">
          <div>
            <div className="wordmark">{t("ORARI")}</div>
            <small>
              {t("Përditësimi i fundit:")}
              <br />
              {today}
            </small>
          </div>
          <button className="sidebar__toggle" onClick={toggleSidebar} aria-label={t("Mbyll menunë")}>
            <i className="bi bi-text-right" />
          </button>
        </div>

        <NavLink to={variant === "admin" ? "/admin/profili" : "/orari/profili"} className="sidebar__user">
          <span className="avatar">{user.initials}</span>
          <span className="min-w-0">
            <span className="name d-block">{user.name}</span>
            <span className="meta">
              {ROLE_LABEL[user.role]} · {user.role === "student" ? user.program ?? user.faculty ?? t("Plotësoni profilin") : user.department ?? user.faculty ?? t("Plotësoni profilin")}
            </span>
          </span>
          <i className="bi bi-chevron-right ms-auto text-body-tertiary" />
        </NavLink>

        <div className="sidebar__scroll">
          <div className="sidebar__search">
            <input
              className="form-control"
              placeholder={t("Kërko menynë...")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <i className="bi bi-search" />
          </div>

          <NavLink to={menu.start.to} end={menu.start.end} className="sidebar__link">
            <i className={`bi ${menu.start.icon}`} />
            {menu.start.label}
          </NavLink>

          <div className="sidebar__label">{t("MENYTË")}</div>
          {filtered.map((item) => (
            <NavLink key={item.to + item.label} to={item.to} end={item.end} className="sidebar__link">
              <i className={`bi ${item.icon}`} />
              {item.label}
              <i className="bi bi-chevron-right chev" />
            </NavLink>
          ))}
          {filtered.length === 0 && <div className="px-4 small text-body-secondary">{t("Asnjë meny nuk u gjet.")}</div>}
        </div>

        <div className="sidebar__footer">
          <strong>{t("Universiteti i Prishtinës")}</strong>
          <div>{t("Orari i provimeve pa konflikte për studentët dhe stafin akademik")}</div>
        </div>
      </aside>

      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}

      <div className="app-main">
        <header className="topbar">
          <button className="topbar__action" onClick={toggleSidebar} aria-label={t("Hap/mbyll menunë")}>
            <i className="bi bi-list fs-4" />
          </button>
          <span className="d-lg-none fw-bold fs-4 text-maroon">{t("ORARI")}</span>

          <div className="ms-auto d-flex align-items-center gap-1">
            <LangSwitch className="me-2" />
            <button
              className="topbar__action"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              title={theme === "light" ? t("Tema e errët") : t("Tema e ndritshme")}
            >
              <i className={`bi ${theme === "light" ? "bi-moon-fill" : "bi-sun-fill"}`} />
            </button>
            <button className="btn btn-outline-primary btn-logout ms-2" onClick={handleLogout}>
              <i className="bi bi-box-arrow-right me-2" />
              {t("Shkyçu")}
            </button>
          </div>
        </header>

        <Outlet />

        <footer className="app-footer">© {new Date().getFullYear()} {t("· Orari i Provimeve, Versioni 1.0.0")}</footer>
      </div>
    </div>
  );
}
