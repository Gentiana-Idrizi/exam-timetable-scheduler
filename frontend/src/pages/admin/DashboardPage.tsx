import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { DataSummary, Health, ScheduleSummary } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import PageHead from "../../components/PageHead";
import StatCard from "../../components/StatCard";
import { formatDate } from "../../utils/slots";
import { t } from "../../i18n";

const STEPS = [
  { to: "/admin/te-dhenat", icon: "bi-database-up", title: t("1. Të dhënat"), text: t("Importo CSV-në e paraqitjeve ose gjenero të dhëna testuese.") },
  { to: "/admin/vizualizimi", icon: "bi-diagram-3", title: t("2. Vizualizimi DSatur"), text: t("Shiko grafin e konflikteve dhe animimin hap pas hapi.") },
  { to: "/admin/orari", icon: "bi-calendar3", title: t("3. Orari"), text: t("Gjenero orarin me data e orë, kontrollo konfliktet, shkarko PDF.") },
  { to: "/admin/publikimi", icon: "bi-send-check", title: t("4. Publikimi"), text: t("Publiko orarin për studentët dhe stafin.") },
  { to: "/admin/krahasimi", icon: "bi-bar-chart-line", title: t("Krahasimi"), text: t("DSatur kundrejt Greedy në skenarë të ndryshëm.") },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState<Health | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [summary, setSummary] = useState<DataSummary | null>(null);
  const [schedules, setSchedules] = useState<ScheduleSummary[]>([]);

  useEffect(() => {
    api.health().then(setHealth).catch((e: Error) => setHealthError(e.message));
    api.dataSummary().then(setSummary).catch(() => undefined);
    api.schedules().then((r) => setSchedules(r.schedules)).catch(() => undefined);
  }, []);

  const published = schedules.find((s) => s.status === "published");

  return (
    <>
      <PageHead title={t("Fillimi")} subtitle={t("Mirë se vini, {0}.", [user?.name])} />
      <div className="app-content">
        <div className="row g-3 mb-4">
          <div className="col-6 col-lg-3"><StatCard icon="bi-people" label={t("Studentë")} value={summary?.batch?.students ?? 0} /></div>
          <div className="col-6 col-lg-3"><StatCard icon="bi-journal-bookmark" label={t("Lëndë")} value={summary?.batch?.courses ?? 0} /></div>
          <div className="col-6 col-lg-3"><StatCard icon="bi-calendar3" label={t("Orare të gjeneruara")} value={schedules.length} /></div>
          <div className="col-6 col-lg-3">
            <StatCard
              icon="bi-broadcast"
              label={t("Orari i publikuar")}
              value={published ? `#${published.id}` : t("Asnjë")}
              hint={published ? `${formatDate(published.firstDate)} – ${formatDate(published.lastDate)}` : t("Studentët ende nuk shohin orar")}
            />
          </div>
        </div>

        <div className="row g-4">
          <div className="col-xl-8">
            <div className="row g-3">
              {STEPS.map((m) => (
                <div className="col-md-6" key={m.to}>
                  <Link to={m.to} className="card h-100 text-reset text-decoration-none">
                    <div className="card-body p-4 d-flex gap-3">
                      <div className="flex-shrink-0" style={{ width: 48, height: 48, borderRadius: 12, display: "grid", placeItems: "center", background: "var(--ets-maroon-soft)", color: "var(--ets-maroon)", fontSize: 20 }}>
                        <i className={`bi ${m.icon}`} />
                      </div>
                      <div>
                        <h3 className="h5 mb-1">{m.title}</h3>
                        <p className="text-body-secondary small mb-0">{m.text}</p>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>

          <div className="col-xl-4">
            <div className="card">
              <div className="card-head">
                <i className="bi bi-activity" />
                <h2>{t("Gjendja e sistemit")}</h2>
              </div>
              <div className="card-body">
                {!health && !healthError && <span className="spinner-border spinner-border-sm text-maroon" />}
                {healthError && (
                  <div className="alert alert-warning small mb-0">
                    <strong>{t("API nuk përgjigjet.")}</strong> {healthError}
                  </div>
                )}
                {health && (
                  <ul className="list-unstyled mb-0 d-grid gap-3">
                    <li className="d-flex justify-content-between">
                      <span><i className="bi bi-hdd-network me-2 text-success" />{t("API (Laminas)")}</span>
                      <span className="badge text-bg-success">{t("Aktive")}</span>
                    </li>
                    <li className="d-flex justify-content-between">
                      <span><i className="bi bi-filetype-php me-2" />{t("PHP")}</span>
                      <span className="fw-semibold">{health.php}</span>
                    </li>
                    <li>
                      <div className="d-flex justify-content-between">
                        <span><i className="bi bi-database me-2" />{t("PostgreSQL")}</span>
                        <span className={`badge ${health.db.status === "ok" ? "text-bg-success" : "text-bg-danger"}`}>
                          {health.db.status === "ok" ? `${health.db.tables ?? 0} tabela` : t("Gabim")}
                        </span>
                      </div>
                      {health.db.message && <div className="small text-danger mt-1">{health.db.message}</div>}
                    </li>
                    <li className="d-flex justify-content-between">
                      <span><i className="bi bi-person-lock me-2" />{t("Administratorë")}</span>
                      <span className="fw-semibold">{health.db.admins ?? "–"}</span>
                    </li>
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
