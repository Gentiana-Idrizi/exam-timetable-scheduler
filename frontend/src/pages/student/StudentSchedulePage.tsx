import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../../api/client";
import type { ScheduleDetail } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import PageHead from "../../components/PageHead";
import TimetableTable from "../../components/TimetableTable";
import { downloadSchedulePdf } from "../../utils/pdf";
import { formatDate, formatDateTime } from "../../utils/slots";
import { t, tr } from "../../i18n";

type View = "mine" | "all";

export default function StudentSchedulePage() {
  const { user, updateUser } = useAuth();
  const isStudent = user?.role === "student";
  const isStaff = user?.role === "staff";

  const [schedule, setSchedule] = useState<ScheduleDetail | null>(null);
  const [myCourses, setMyCourses] = useState<string[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("mine");

  const [codeInput, setCodeInput] = useState(user?.studentCode ?? "");
  const [editing, setEditing] = useState(!user?.studentCode);
  const [saving, setSaving] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .publishedSchedule()
      .then((res) => {
        if (res.published) {
          setSchedule(res.schedule);
          setMyCourses(res.myCourses);
          if (!res.myCourses || res.myCourses.length === 0) setView("all");
        } else {
          setSchedule(null);
          setMessage(tr(res.message));
        }
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  async function saveCode(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setCodeError(null);
    try {
      const { user: updated } = await api.updateProfile({ studentCode: codeInput.trim() || null });
      updateUser(updated);
      setEditing(!updated.studentCode);
      setView("mine");
      load();
    } catch (err) {
      setCodeError(err instanceof Error ? err.message : t("Ruajtja dështoi."));
    } finally {
      setSaving(false);
    }
  }

  const hasCode = Boolean(user?.studentCode);
  const canShowMine = myCourses !== null && (isStudent ? hasCode : true);
  const showMine = canShowMine && view === "mine";
  const courseName = (code: string) =>
    schedule?.timetable.flatMap((s) => s.courses).find((c) => c.code === code)?.name ?? code;

  return (
    <>
      <PageHead title={t("Orari i provimeve")} subtitle={t("Mirë se vini, {0}", [user?.name ?? ""])} />
      <div className="app-content">
        {isStudent && (
          <div className="card mb-4">
            <div className="card-head">
              <i className="bi bi-person-vcard" />
              <h2>{t("Provimet e mia")}</h2>
              {hasCode && !editing && (
                <button className="btn btn-link btn-sm ms-auto" onClick={() => setEditing(true)}>{t("Ndrysho ID-në")}</button>
              )}
            </div>
            <div className="card-body p-4">
              {editing ? (
                <form className="d-flex flex-wrap gap-2 align-items-end" onSubmit={saveCode}>
                  <div style={{ minWidth: 260 }}>
                    <label className="form-label small">{t("ID-ja e studentit (si në SEMS)")}</label>
                    <input className="form-control" placeholder={t("p.sh. 200719100024")} value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? <span className="spinner-border spinner-border-sm" /> : t("Ruaj")}
                  </button>
                  {hasCode && <button type="button" className="btn btn-link" onClick={() => setEditing(false)}>{t("Anulo")}</button>}
                  <div className="w-100 small text-body-secondary">
                    {t("Me ID-në tuaj shfaqen vetëm provimet që keni paraqitur. Pa të, shihni orarin e plotë të fakultetit.")}
                  </div>
                  {codeError && <div className="w-100 alert alert-danger small py-2 mb-0">{codeError}</div>}
                </form>
              ) : (
                <div className="d-flex flex-wrap align-items-center gap-3">
                  <span><i className="bi bi-check-circle-fill text-success me-2" />{t("ID-ja e lidhur:")} <strong>{user?.studentCode}</strong></span>
                  {schedule && myCourses !== null && (
                    <span className="text-body-secondary small">
                      {myCourses.length > 0
                        ? t("{0} provime të paraqitura në këtë afat", [myCourses.length])
                        : t("Me këtë ID nuk ka provime të paraqitura në orarin e publikuar. Po shfaqet orari i plotë.")}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {isStaff && schedule && (
          <div className="card mb-4">
            <div className="card-head">
              <i className="bi bi-journal-bookmark" />
              <h2>{t("Lëndët që ligjëroni")}</h2>
            </div>
            <div className="card-body p-4">
              {myCourses && myCourses.length > 0 ? (
                <div className="d-flex flex-wrap gap-2">
                  {myCourses.map((code) => (
                    <span key={code} className="badge rounded-pill text-bg-light border px-3 py-2 fw-semibold">
                      {code} · {courseName(code)}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-body-secondary small">
                  {t("Nuk ka lëndë të caktuara për ju në orarin e publikuar. Lëndët i cakton administrata e fakultetit.")}
                </div>
              )}
            </div>
          </div>
        )}

        {loading && <span className="spinner-border text-maroon" />}
        {error && <div className="alert alert-danger">{error}</div>}

        {!loading && !schedule && !error && (
          <div className="card">
            <div className="card-head">
              <i className="bi bi-calendar3" />
              <h2>{t("Orari përfundimtar")}</h2>
            </div>
            <div className="card-body text-center py-5">
              <div className="mx-auto mb-3 d-grid rounded-circle"
                style={{ width: 72, height: 72, placeItems: "center", background: "var(--ets-maroon-soft)" }}>
                <i className="bi bi-hourglass-split fs-2 text-maroon" />
              </div>
              <h3 className="h4">{message ?? t("Orari përfundimtar i provimeve nuk është caktuar ende.")}</h3>
              <p className="text-body-secondary mb-0">
                {t("Sapo administrata e fakultetit ta publikojë, orari do të shfaqet këtu dhe mund ta shkarkoni në PDF.")}
              </p>
            </div>
          </div>
        )}

        {schedule && (
          <>
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <div className="card h-100"><div className="card-body">
                  <div className="stat-card__label">{t("Periudha e provimeve")}</div>
                  <div className="fs-5 fw-semibold font-serif">{formatDate(schedule.firstDate)} – {formatDate(schedule.lastDate)}</div>
                </div></div>
              </div>
              <div className="col-md-4">
                <div className="card h-100"><div className="card-body">
                  <div className="stat-card__label">{showMine ? t("Provimet e mia") : t("Provime / termine")}</div>
                  <div className="fs-5 fw-semibold font-serif">
                    {showMine ? `${myCourses?.length ?? 0} provime` : t("{0} lëndë në {1} termine", [schedule.dataset.courses, schedule.slots])}
                  </div>
                </div></div>
              </div>
              <div className="col-md-4">
                <div className="card h-100"><div className="card-body">
                  <div className="stat-card__label">{t("Publikuar më")}</div>
                  <div className="fs-5 fw-semibold font-serif">{formatDateTime(schedule.publishedAt)}</div>
                </div></div>
              </div>
            </div>

            <div className="card">
              <div className="card-head flex-wrap">
                <i className="bi bi-calendar3" />
                <h2>{showMine ? t("Provimet e mia") : t("Orari përfundimtar i provimeve")}</h2>
                <span className="badge text-bg-success"><i className="bi bi-shield-check me-1" />{t("Pa konflikte")}</span>
                <div className="ms-auto d-flex flex-wrap gap-2">
                  {canShowMine && (
                    <div className="btn-group btn-group-sm" role="group">
                      <button className={`btn ${view === "mine" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setView("mine")}>{t("Të miat")}</button>
                      <button className={`btn ${view === "all" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setView("all")}>{t("I gjithë orari")}</button>
                    </div>
                  )}
                  <input className="form-control form-control-sm" style={{ width: 200 }} placeholder={t("Kërko lëndën...")}
                    value={search} onChange={(e) => setSearch(e.target.value)} />
                  <button
                    className="btn btn-primary btn-sm text-nowrap"
                    onClick={() =>
                      downloadSchedulePdf(schedule, showMine
                        ? { onlyCodes: myCourses, heading: isStudent ? t("Provimet e mia · {0}", [user?.studentCode]) : t("Provimet e lëndëve të mia · {0}", [user?.name]) }
                        : {})
                    }
                  >
                    <i className="bi bi-file-earmark-pdf me-1" />{t("Shkarko PDF")}
                  </button>
                </div>
              </div>
              <div className="p-4">
                <TimetableTable
                  timetable={schedule.timetable}
                  filter={search}
                  onlyCodes={showMine ? myCourses : null}
                  emptyMessage={showMine ? (isStudent ? t("Nuk keni provime të paraqitura në këtë orar.") : t("Lëndët tuaja nuk kanë provime në këtë orar.")) : undefined}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
