import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { ScheduleSummary } from "../../api/types";
import PageHead from "../../components/PageHead";
import { ALGORITHM_LABELS, formatDate, formatDateTime } from "../../utils/slots";
import { StatusBadge } from "./SchedulesPage";
import { t } from "../../i18n";

export default function PublishPage() {
  const [list, setList] = useState<ScheduleSummary[] | null>(null);
  const [activeBatchId, setActiveBatchId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(() => {
    api
      .schedules()
      .then((r) => {
        setList(r.schedules);
        setActiveBatchId(r.activeBatchId);
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const [notice, setNotice] = useState<string | null>(null);

  async function act(id: number, action: "publish" | "unpublish" | "delete") {
    if (action === "publish" && !window.confirm(t("Ta publikoj orarin #{0}? Studentët dhe stafi do ta shohin menjëherë.", [id]))) return;
    if (action === "delete" && !window.confirm(t("Ta fshij draftin #{0}? Ky veprim nuk mund të kthehet.", [id]))) return;
    setBusy(id);
    setError(null);
    setNotice(null);
    try {
      if (action === "publish") await api.publishSchedule(id);
      else if (action === "unpublish") await api.unpublishSchedule(id);
      else await api.deleteSchedule(id);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Veprimi dështoi."));
    } finally {
      setBusy(null);
    }
  }

  async function deleteAllDrafts(count: number) {
    if (!window.confirm(t("Të fshihen të gjitha {0} oraret draft? Ky veprim nuk mund të kthehet. Orari i publikuar nuk preket.", [count]))) return;
    setBusy(-1);
    setError(null);
    setNotice(null);
    try {
      const { deleted } = await api.deleteAllDrafts();
      setNotice(t("U fshinë {0} orare draft.", [deleted]));
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Fshirja dështoi."));
    } finally {
      setBusy(null);
    }
  }

  const isStale = (s: ScheduleSummary) => activeBatchId !== null && s.batchId !== activeBatchId;

  const published = list?.find((s) => s.status === "published") ?? null;
  const drafts = list?.filter((s) => s.status === "draft") ?? [];

  return (
    <>
      <PageHead title={t("Publikimi")} subtitle={t("Vetëm orari i publikuar u shfaqet studentëve dhe stafit. Në çdo moment mund të ketë vetëm një orar të publikuar.")} />
      <div className="app-content">
        {error && <div className="alert alert-danger">{error}</div>}
        {notice && <div className="alert alert-success"><i className="bi bi-check-circle me-2" />{notice}</div>}

        <div className="card mb-4">
          <div className="card-head">
            <i className="bi bi-broadcast" />
            <h2>{t("Orari i publikuar aktualisht")}</h2>
          </div>
          <div className="card-body p-4">
            {list === null && <span className="spinner-border spinner-border-sm text-maroon" />}
            {list !== null && !published && (
              <div className="d-flex align-items-center gap-3">
                <i className="bi bi-hourglass-split fs-3 text-body-tertiary" />
                <div>
                  <div className="fw-semibold">{t("Asnjë orar nuk është publikuar.")}</div>
                  <div className="small text-body-secondary">
                    {t("Studentët shohin mesazhin “Orari përfundimtar i provimeve nuk është caktuar ende.”")}
                  </div>
                </div>
              </div>
            )}
            {published && (
              <div className="d-flex flex-wrap align-items-center gap-3">
                <div className="stat-card__icon" style={{ width: 48, height: 48, display: "grid", placeItems: "center", borderRadius: 12, background: "rgba(35,144,92,.12)", color: "#23905c", fontSize: 22 }}>
                  <i className="bi bi-check2-circle" />
                </div>
                <div className="me-auto">
                  <div className="fw-semibold">{t("Orari #")}{published.id} · {published.slots} {t("termine në")} {published.days ?? 0} {t("ditë")}</div>
                  <div className="small text-body-secondary">
                    {formatDate(published.firstDate)} – {formatDate(published.lastDate)} · {ALGORITHM_LABELS[published.algorithm]} {t("· të dhënat:")} {published.dataset.fileName ?? t("Gjeneruar")} {t("· publikuar më")} {formatDateTime(published.publishedAt)}
                  </div>
                </div>
                {isStale(published) && (
                  <div className="alert alert-warning small w-100 mb-0 order-last">
                    <i className="bi bi-exclamation-triangle me-1" />
                    {t("Orari i publikuar është nga të dhëna më të vjetra se importi aktiv. Studentët e importit aktiv nuk i shohin provimet e tyre te “Të miat”. Gjeneroni një orar të ri dhe publikojeni.")}
                  </div>
                )}
                <Link to={`/admin/orari?id=${published.id}`} className="btn btn-outline-secondary btn-sm">{t("Shiko")}</Link>
                <button className="btn btn-outline-primary btn-sm" disabled={busy !== null} onClick={() => act(published.id, "unpublish")}>
                  <i className="bi bi-arrow-counterclockwise me-1" />{t("Tërhiq publikimin")}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <i className="bi bi-file-earmark-text" />
            <h2>{t("Oraret draft")}</h2>
            <button className="btn btn-sm btn-outline-danger ms-auto" disabled={busy !== null || drafts.length === 0}
              onClick={() => deleteAllDrafts(drafts.length)}>
              {busy === -1 ? <span className="spinner-border spinner-border-sm" /> : (<><i className="bi bi-trash me-1" />{t("Fshi të gjitha draftet")}</>)}
            </button>
            <Link to="/admin/orari" className="btn btn-sm btn-primary"><i className="bi bi-plus-lg me-1" />{t("Gjenero orar të ri")}</Link>
          </div>
          <div className="table-responsive">
            <table className="table align-middle mb-0 small">
              <thead>
                <tr>
                  <th className="ps-4">#</th>
                  <th>{t("Krijuar")}</th>
                  <th>{t("Të dhënat")}</th>
                  <th>{t("Algoritmi")}</th>
                  <th>{t("Termine")}</th>
                  <th>{t("Ditë")}</th>
                  <th>{t("Periudha")}</th>
                  <th>{t("Statusi")}</th>
                  <th className="text-end pe-4">{t("Veprimi")}</th>
                </tr>
              </thead>
              <tbody>
                {drafts.map((s) => (
                  <tr key={s.id}>
                    <td className="ps-4 fw-semibold">{s.id}</td>
                    <td>{formatDateTime(s.createdAt)}</td>
                    <td className="text-truncate" style={{ maxWidth: 180 }}>{s.dataset.fileName ?? t("Gjeneruar")}</td>
                    <td>{ALGORITHM_LABELS[s.algorithm]}</td>
                    <td className="fw-semibold">{s.slots}</td>
                    <td>{s.days ?? "–"}</td>
                    <td>{formatDate(s.firstDate)} – {formatDate(s.lastDate)}</td>
                    <td>
                      <StatusBadge status={s.status} />
                      {isStale(s) && <span className="badge text-bg-warning ms-1">{t("E vjetër")}</span>}
                    </td>
                    <td className="text-end pe-4">
                      <Link to={`/admin/orari?id=${s.id}`} className="btn btn-link btn-sm">{t("Shiko")}</Link>
                      <button className="btn btn-outline-danger btn-sm me-2" disabled={busy !== null} onClick={() => act(s.id, "delete")}
                        title={t("Fshi draftin")} aria-label={t("Fshi draftin #{0}", [s.id])}>
                        <i className="bi bi-trash" />
                      </button>
                      <button className="btn btn-primary btn-sm" disabled={busy !== null || isStale(s)} onClick={() => act(s.id, "publish")}
                        title={isStale(s) ? t("Ky orar është nga të dhëna të vjetra dhe nuk mund të publikohet") : undefined}>
                        {busy === s.id ? <span className="spinner-border spinner-border-sm" /> : (<><i className="bi bi-send-check me-1" />{t("Publiko orarin")}</>)}
                      </button>
                    </td>
                  </tr>
                ))}
                {list !== null && drafts.length === 0 && (
                  <tr>
                    <td colSpan={9} className="text-center text-body-secondary py-4">{t("Nuk ka orare draft.")}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
