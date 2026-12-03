import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../api/client";
import type { Algorithm, DataSummary, ScheduleDetail, ScheduleSummary } from "../../api/types";
import PageHead from "../../components/PageHead";
import ScheduleValidation from "../../components/ScheduleValidation";
import TimetableTable from "../../components/TimetableTable";
import { downloadSchedulePdf } from "../../utils/pdf";
import { ALGORITHM_LABELS, formatDate, formatDateTime, formatMs, nextMonday } from "../../utils/slots";
import { t } from "../../i18n";

export function StatusBadge({ status }: { status: ScheduleSummary["status"] }) {
  return status === "published" ? (
    <span className="badge text-bg-success"><i className="bi bi-broadcast me-1" />{t("I publikuar")}</span>
  ) : (
    <span className="badge text-bg-light border">{t("Draft")}</span>
  );
}

export default function SchedulesPage() {
  const [params, setParams] = useSearchParams();
  const selectedId = Number(params.get("id")) || null;

  const [summary, setSummary] = useState<DataSummary | null>(null);
  const [list, setList] = useState<ScheduleSummary[]>([]);
  const [detail, setDetail] = useState<ScheduleDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [form, setForm] = useState({
    startDate: nextMonday(),
    times: "09:00, 12:00, 15:00",
    skipWeekends: true,
    onePerDay: true,
    algorithm: "dsatur" as Algorithm,
  });

  const [excludedText, setExcludedText] = useState("");
  const [excludedTouched, setExcludedTouched] = useState(false);
  const [loadingHolidays, setLoadingHolidays] = useState(false);

  const fillHolidays = useCallback(async (startDate: string) => {
    const year = Number(startDate.slice(0, 4));
    if (!year) return;
    setLoadingHolidays(true);
    try {
      const years = [year, year + 1];
      const lists = await Promise.all(years.map((y) => api.holidays(y)));
      const lines = lists
        .flatMap((l) => l.holidays)
        .filter((h) => h.date >= startDate)
        .slice(0, 14)
        .map((h) => `${h.date} ${t(h.name)}`);
      setExcludedText(lines.join("\n"));
    } catch {
    } finally {
      setLoadingHolidays(false);
    }
  }, []);

  useEffect(() => {
    if (!excludedTouched) void fillHolidays(form.startDate);
  }, [form.startDate, excludedTouched, fillHolidays]);

  const excludedDates = excludedText
    .split("\n")
    .map((line) => line.trim().match(/^(\d{4}-\d{2}-\d{2})/)?.[1])
    .filter((d): d is string => Boolean(d));

  const loadList = useCallback(() => {
    api.schedules().then((r) => setList(r.schedules)).catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    api.dataSummary().then(setSummary).catch(() => undefined);
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    api.schedule(selectedId).then((r) => setDetail(r.schedule)).catch((e: Error) => setError(e.message));
  }, [selectedId]);

  function select(id: number | null) {
    setParams(id ? { id: String(id) } : {});
  }

  async function run(label: string, action: () => Promise<void>) {
    setBusy(label);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Veprimi dështoi."));
    } finally {
      setBusy(null);
    }
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    const times = form.times.split(/[,\s;]+/).filter(Boolean);
    run("create", async () => {
      const { schedule } = await api.createSchedule({ ...form, times, excludedDates });
      setDetail(schedule);
      select(schedule.id);
      loadList();
    });
  }

  const publish = (id: number) =>
    run("publish", async () => {
      if (!window.confirm(t("Ta publikoj këtë orar? Studentët dhe stafi do ta shohin menjëherë. Orari i publikuar më parë (nëse ka) kthehet në draft."))) return;
      const { schedule } = await api.publishSchedule(id);
      setDetail(schedule);
      loadList();
    });

  const unpublish = (id: number) =>
    run("unpublish", async () => {
      const { schedule } = await api.unpublishSchedule(id);
      setDetail(schedule);
      loadList();
    });

  const remove = (id: number) =>
    run("delete", async () => {
      if (!window.confirm(t("Ta fshij këtë draft? Ky veprim nuk mund të kthehet."))) return;
      await api.deleteSchedule(id);
      select(null);
      loadList();
    });

  const draftCount = list.filter((s) => s.status === "draft").length;

  const removeAllDrafts = () =>
    run("delete-all", async () => {
      if (!window.confirm(t("Të fshihen të gjitha {0} oraret draft? Ky veprim nuk mund të kthehet. Orari i publikuar nuk preket.", [draftCount]))) return;
      await api.deleteAllDrafts();
      if (detail?.status === "draft") select(null);
      loadList();
    });

  const batch = summary?.batch;

  return (
    <>
      <PageHead
        title={t("Orari i provimeve")}
        subtitle={t("Gjeneroni orarin nga paraqitjet e importuara, kontrollojeni, shkarkojeni në PDF dhe publikojeni.")}
      />
      <div className="app-content">
        {error && (
          <div className="alert alert-danger d-flex gap-2">
            <i className="bi bi-exclamation-triangle" />
            {error}
          </div>
        )}

        <div className="row g-4 mb-4">
          <div className="col-xl-5">
            <div className="card h-100">
              <div className="card-head">
                <i className="bi bi-magic" />
                <h2>{t("Gjenero orar të ri")}</h2>
              </div>
              <form className="card-body p-4" onSubmit={handleCreate}>
                {batch ? (
                  <div className="small mb-3 p-3 rounded bg-body-tertiary">
                    <div className="fw-semibold mb-1"><i className="bi bi-database me-1" />{t("Të dhënat aktive")}</div>
                    {batch.fileName ?? t("Gjeneruar")} · {batch.enrollments} {t("paraqitje ·")} {batch.students} {t("studentë ·")} {batch.courses} {t("lëndë")}
                  </div>
                ) : (
                  <div className="alert alert-warning small">
                    {t("Ende nuk ka të dhëna.")} <Link to="/admin/te-dhenat">{t("Importoni paraqitjet")}</Link> {t("fillimisht.")}
                  </div>
                )}
                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="form-label">{t("Data e fillimit")}</label>
                    <input type="date" className="form-control" value={form.startDate} required
                      onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label">{t("Algoritmi")}</label>
                    <select className="form-select" value={form.algorithm}
                      onChange={(e) => setForm({ ...form, algorithm: e.target.value as Algorithm })}>
                      <option value="dsatur">{t("DSatur (rekomandohet)")}</option>
                      <option value="greedy">{t("Greedy")}</option>
                      <option value="welsh-powell">{t("Greedy (Welsh–Powell)")}</option>
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label">{t("Oraret e provimeve në ditë")}</label>
                    <input className="form-control" value={form.times} placeholder="09:00, 12:00, 15:00"
                      onChange={(e) => setForm({ ...form, times: e.target.value })} />
                    <div className="form-text">{t("Çdo orë është një termin. Pas termineve të një dite kalohet në ditën tjetër.")}</div>
                  </div>
                  <div className="col-12">
                    <div className="d-flex align-items-center mb-1">
                      <label className="form-label mb-0">{t("Ditët pa provime")}</label>
                      <button type="button" className="btn btn-link btn-sm ms-auto p-0" disabled={loadingHolidays}
                        onClick={() => { setExcludedTouched(false); void fillHolidays(form.startDate); }}>
                        <i className="bi bi-arrow-repeat me-1" />{t("Festat zyrtare")}
                      </button>
                    </div>
                    <textarea className="form-control font-monospace small" rows={4} value={excludedText}
                      placeholder={t("2027-01-01 Viti i Ri")}
                      onChange={(e) => { setExcludedText(e.target.value); setExcludedTouched(true); }} />
                    <div className="form-text">
                      {t("Një datë për rresht (VVVV-MM-DD). Festat zyrtare të Kosovës plotësohen automatikisht; Bajramet shpallen çdo vit nga Qeveria, prandaj shtojini manualisht.")} {excludedDates.length} {t("ditë do të kapërcehen.")}
                    </div>
                  </div>
                  <div className="col-12">
                    <div className="form-check">
                      <input id="skipWeekends" type="checkbox" className="form-check-input" checked={form.skipWeekends}
                        onChange={(e) => setForm({ ...form, skipWeekends: e.target.checked })} />
                      <label htmlFor="skipWeekends" className="form-check-label">{t("Pa provime të shtunën dhe të dielën")}</label>
                    </div>
                    <div className="form-check">
                      <input id="onePerDay" type="checkbox" className="form-check-input" checked={form.onePerDay}
                        onChange={(e) => setForm({ ...form, onePerDay: e.target.checked })} />
                      <label htmlFor="onePerDay" className="form-check-label">{t("Maksimum një provim në ditë për student")}</label>
                    </div>
                    <div className="form-text">
                      {form.onePerDay
                        ? "Çdo ngjyrë e DSatur bëhet një ditë; lëndët e së njëjtës ditë ndahen nëpër oraret e ditës. Periudha e afatit zgjatet."
                        : "Çdo ngjyrë bëhet një termin (datë + orë); studenti mund të ketë disa provime në të njëjtën ditë."}
                    </div>
                  </div>
                  <div className="col-12 d-grid">
                    <button type="submit" className="btn btn-primary" disabled={!batch || busy === "create"}>
                      {busy === "create" ? <span className="spinner-border spinner-border-sm" /> : (<><i className="bi bi-play-circle me-2" />{t("Gjenero orarin")}</>)}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>

          <div className="col-xl-7">
            <div className="card h-100">
              <div className="card-head">
                <i className="bi bi-list-check" />
                <h2>{t("Oraret e gjeneruara")}</h2>
                <button className="btn btn-sm btn-outline-danger ms-auto" disabled={busy !== null || draftCount === 0} onClick={removeAllDrafts}>
                  {busy === "delete-all" ? <span className="spinner-border spinner-border-sm" /> : (<><i className="bi bi-trash me-1" />{t("Fshi të gjitha draftet")}</>)}
                </button>
              </div>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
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
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((s) => (
                      <tr key={s.id} role="button" className={s.id === selectedId ? "table-active" : ""} onClick={() => select(s.id)}>
                        <td className="ps-4 fw-semibold">{s.id}</td>
                        <td>{formatDateTime(s.createdAt)}</td>
                        <td className="text-truncate" style={{ maxWidth: 180 }} title={s.dataset.fileName ?? undefined}>
                          {s.dataset.source === "csv" ? <i className="bi bi-filetype-csv me-1" /> : <i className="bi bi-shuffle me-1" />}
                          {s.dataset.fileName ?? t("Gjeneruar")}
                          {batch && s.batchId !== batch.id && <span className="badge text-bg-warning ms-1">{t("E vjetër")}</span>}
                        </td>
                        <td>{ALGORITHM_LABELS[s.algorithm]}</td>
                        <td className="fw-semibold">{s.slots}</td>
                        <td>{s.days ?? "–"}{s.onePerDay && <i className="bi bi-person-check ms-1 text-success" title={t("Maksimum një provim në ditë për student")} />}</td>
                        <td>{formatDate(s.firstDate)} – {formatDate(s.lastDate)}</td>
                        <td><StatusBadge status={s.status} /></td>
                      </tr>
                    ))}
                    {list.length === 0 && (
                      <tr>
                        <td colSpan={8} className="text-center text-body-secondary py-4">{t("Ende nuk është gjeneruar asnjë orar.")}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {detail && (
          <div className="card">
            <div className="card-head flex-wrap">
              <i className="bi bi-calendar3" />
              <h2>{t("Orari #")}{detail.id}</h2>
              <StatusBadge status={detail.status} />
              <span className="small text-body-secondary">
                {ALGORITHM_LABELS[detail.algorithm]} · {formatMs(detail.timeMs)}
                {detail.publishedAt && t(" · publikuar më {0}", [formatDateTime(detail.publishedAt)])}
              </span>
              <div className="ms-auto d-flex flex-wrap gap-2">
                <button className="btn btn-outline-secondary btn-sm" onClick={() => downloadSchedulePdf(detail)}>
                  <i className="bi bi-file-earmark-pdf me-1" />{t("Shkarko PDF")}
                </button>
                {detail.status === "draft" ? (
                  <>
                    <button className="btn btn-outline-danger btn-sm" disabled={busy !== null} onClick={() => remove(detail.id)}>
                      <i className="bi bi-trash me-1" />{t("Fshi")}
                    </button>
                    <button className="btn btn-primary btn-sm" disabled={busy !== null || !detail.validation.valid || (batch !== null && batch !== undefined && detail.batchId !== batch.id)} onClick={() => publish(detail.id)}>
                      <i className="bi bi-send-check me-1" />{t("Publiko orarin")}
                    </button>
                  </>
                ) : (
                  <button className="btn btn-outline-primary btn-sm" disabled={busy !== null} onClick={() => unpublish(detail.id)}>
                    <i className="bi bi-arrow-counterclockwise me-1" />{t("Tërhiq publikimin")}
                  </button>
                )}
              </div>
            </div>
            <div className="p-4">
              {batch && detail.batchId !== batch.id && (
                <div className="alert alert-warning small d-flex gap-2">
                  <i className="bi bi-exclamation-triangle" />
                  <div>
                    {t("Ky orar është gjeneruar nga të dhëna më të vjetra (")}<strong>{detail.dataset.fileName ?? t("Gjeneruar")}</strong>{t("), jo nga importi aktiv (")}<strong>{batch.fileName ?? t("Gjeneruar")}</strong>{t("). Studentët e importit aktiv nuk do t'i shohin provimet e tyre te “Provimet e mia”. Ky orar nuk mund të publikohet; gjeneroni një orar të ri.")}
                  </div>
                </div>
              )}
              <div className="mb-4">
                <ScheduleValidation schedule={detail} />
              </div>
              {detail.excludedDates.length > 0 && (
                <div className="small text-body-secondary mb-3">
                  <i className="bi bi-calendar-x me-1" />{t("Ditë pa provime:")} {detail.excludedDates.map(formatDate).join(", ")}
                </div>
              )}
              <TimetableTable timetable={detail.timetable} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
