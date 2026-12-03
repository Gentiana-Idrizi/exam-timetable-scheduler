import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { Batch, DataSummary, ImportReport } from "../../api/types";
import PageHead from "../../components/PageHead";
import StatCard from "../../components/StatCard";
import { formatDateTime } from "../../utils/slots";
import { t, tr } from "../../i18n";

const SOURCE_LABEL = { csv: t("Import CSV"), generator: t("Gjenerues") } as const;

export default function DataPage() {
  const [summary, setSummary] = useState<DataSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const [gen, setGen] = useState({ courses: 40, students: 800, programs: 4, years: 3, seed: 42 });
  const [generating, setGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [search, setSearch] = useState("");

  function load() {
    api.dataSummary().then(setSummary).catch((e: Error) => setLoadError(e.message));
  }
  useEffect(load, []);

  const [deleting, setDeleting] = useState<number | "all" | null>(null);
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null);

  async function removeBatch(b: Batch) {
    const label = b.fileName ?? SOURCE_LABEL[b.source];
    const hasPublished = summary?.publishedBatchId === b.id;
    const warning = hasPublished
      ? t("Ky import ka orarin e PUBLIKUAR. Fshirja e heq edhe orarin e publikuar dhe studentët nuk do ta shohin më.\n\n")
      : "";
    if (!window.confirm(t("{0}Ta fshij importin “{1}” bashkë me paraqitjet dhe oraret e tij? Ky veprim nuk mund të kthehet.", [warning, label]))) return;
    setDeleting(b.id);
    setLoadError(null);
    try {
      await api.deleteBatch(b.id);
      setDeleteMessage(t("Importi “{0}” u fshi.", [label]));
      setReport(null);
      load();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t("Fshirja dështoi."));
    } finally {
      setDeleting(null);
    }
  }

  async function removeAll() {
    if (!window.confirm(t("Të fshihen TË GJITHA të dhënat: importet, paraqitjet dhe të gjitha oraret (edhe ai i publikuar)? Llogaritë e përdoruesve nuk preken. Ky veprim nuk mund të kthehet."))) return;
    setDeleting("all");
    setLoadError(null);
    try {
      const { deleted } = await api.deleteAllData();
      setDeleteMessage(t("U fshinë {0} importe dhe të gjitha oraret.", [deleted]));
      setReport(null);
      setGenMessage(null);
      load();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t("Fshirja dështoi."));
    } finally {
      setDeleting(null);
    }
  }

  async function handleImport(e: FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setImportError(null);
    setReport(null);
    try {
      const res = await api.importCsv(file);
      setReport(res.report);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      load();
    } catch (err) {
      const data = (err as { data?: { report?: ImportReport } }).data;
      if (data?.report) setReport(data.report);
      setImportError(err instanceof Error ? err.message : t("Importi dështoi."));
    } finally {
      setUploading(false);
    }
  }

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setGenMessage(null);
    try {
      const res = await api.generateData(gen);
      setGenMessage({
        ok: true,
        text: t("U ruajtën {0} paraqitje për {1} studentë dhe {2} lëndë.", [res.batch.enrollments, res.batch.students, res.batch.courses]),
      });
      load();
    } catch (err) {
      setGenMessage({ ok: false, text: err instanceof Error ? err.message : t("Gjenerimi dështoi.") });
    } finally {
      setGenerating(false);
    }
  }

  const courses = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = summary?.courses ?? [];
    return q ? list.filter((c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) : list;
  }, [summary, search]);

  const batch = summary?.batch;

  return (
    <>
      <PageHead
        title={t("Të dhënat")}
        subtitle={t("Importoni paraqitjet e provimeve nga CSV (p.sh. eksport nga SEMS) ose gjeneroni të dhëna testuese.")}
      />
      <div className="app-content">
        {loadError && <div className="alert alert-danger">{loadError}</div>}
        {deleteMessage && (
          <div className="alert alert-success alert-dismissible">
            <i className="bi bi-check-circle me-2" />{deleteMessage}
            <button type="button" className="btn-close" aria-label={t("Mbyll")} onClick={() => setDeleteMessage(null)} />
          </div>
        )}

        <div className="row g-3 mb-4">
          <div className="col-6 col-lg-3"><StatCard icon="bi-people" label={t("Studentë")} value={batch?.students ?? 0} /></div>
          <div className="col-6 col-lg-3"><StatCard icon="bi-journal-bookmark" label={t("Lëndë")} value={batch?.courses ?? 0} /></div>
          <div className="col-6 col-lg-3"><StatCard icon="bi-pencil-square" label={t("Paraqitje")} value={batch?.enrollments ?? 0} /></div>
          <div className="col-6 col-lg-3">
            <StatCard
              icon={batch?.source === "generator" ? "bi-shuffle" : "bi-filetype-csv"}
              label={t("Burimi aktiv")}
              value={batch ? SOURCE_LABEL[batch.source] : "–"}
              hint={batch ? formatDateTime(batch.createdAt) : t("Ende pa të dhëna")}
            />
          </div>
        </div>

        <div className="row g-4 mb-4">
          <div className="col-xl-7">
            <div className="card h-100">
              <div className="card-head">
                <i className="bi bi-filetype-csv" />
                <h2>{t("Importi i paraqitjeve (CSV)")}</h2>
              </div>
              <form className="card-body p-4" onSubmit={handleImport}>
                <p className="small text-body-secondary">
                  {t("Çdo rresht përmban identifikuesin e studentit dhe kodin e lëndës. Kolonat opsionale: emri i lëndës, drejtimi dhe viti. Ndarësi mund të jetë")} <code>,</code> {t("ose")} <code>;</code>.
                </p>
                <pre className="bg-body-tertiary rounded p-3 small mb-3">
{`student_id;course_code;course_name
200719100024;IKS-201;Bazat e të dhënave
200719100024;IKS-202;Algoritmet
200719100031;IKS-201;Bazat e të dhënave`}
                </pre>
                <div className="d-flex flex-wrap gap-2 align-items-center">
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".csv,.txt,text/csv"
                    className="form-control"
                    style={{ maxWidth: 380 }}
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                  <button type="submit" className="btn btn-primary" disabled={!file || uploading}>
                    {uploading ? <span className="spinner-border spinner-border-sm" /> : (<><i className="bi bi-upload me-2" />{t("Importo")}</>)}
                  </button>
                  <a href="/samples/sample-registrations.csv" download className="btn btn-link">
                    <i className="bi bi-download me-1" />{t("Shkarko CSV shembull")}
                  </a>
                </div>

                {importError && <div className="alert alert-danger small mt-3 mb-0">{importError}</div>}
                {report && <ImportReportView report={report} />}
              </form>
            </div>
          </div>

          <div className="col-xl-5">
            <div className="card h-100">
              <div className="card-head">
                <i className="bi bi-shuffle" />
                <h2>{t("Gjeneruesi i të dhënave testuese")}</h2>
              </div>
              <form className="card-body p-4" onSubmit={handleGenerate}>
                <p className="small text-body-secondary">
                  {t("Krijon rastësisht paraqitje realiste sipas drejtimeve dhe viteve të studimit, dhe i ruan si grupin aktiv.")}
                </p>
                <div className="row g-3">
                  {([
                    ["courses", t("Lëndë"), 2, 400],
                    ["students", t("Studentë"), 1, 20000],
                    ["programs", t("Drejtime"), 1, 4],
                    ["years", t("Vite studimi"), 1, 3],
                    ["seed", t("Seed"), 0, 999999],
                  ] as const).map(([key, label, min, max]) => (
                    <div className="col-6" key={key}>
                      <label className="form-label small">{label}</label>
                      <input
                        type="number"
                        className="form-control"
                        min={min}
                        max={max}
                        value={gen[key]}
                        onChange={(e) => setGen((g) => ({ ...g, [key]: Number(e.target.value) }))}
                      />
                    </div>
                  ))}
                  <div className="col-6 d-grid align-items-end">
                    <button type="submit" className="btn btn-primary" disabled={generating}>
                      {generating ? <span className="spinner-border spinner-border-sm" /> : (<><i className="bi bi-magic me-2" />{t("Gjenero")}</>)}
                    </button>
                  </div>
                </div>
                {genMessage && (
                  <div className={`alert ${genMessage.ok ? "alert-success" : "alert-danger"} small mt-3 mb-0`}>{genMessage.text}</div>
                )}
              </form>
            </div>
          </div>
        </div>

        {batch && (
          <div className="alert alert-light border d-flex flex-wrap align-items-center gap-2 mb-4">
            <i className="bi bi-arrow-right-circle text-maroon" />
            <span>{t("Të dhënat janë gati. Hapi tjetër:")}</span>
            <Link to="/admin/vizualizimi" className="btn btn-sm btn-outline-primary">{t("Shiko grafin e konflikteve")}</Link>
            <Link to="/admin/orari" className="btn btn-sm btn-primary">{t("Gjenero orarin")}</Link>
          </div>
        )}

        <div className="row g-4">
          <div className="col-xl-8">
            <div className="card">
              <div className="card-head">
                <i className="bi bi-journal-bookmark" />
                <h2>{t("Lëndët e paraqitura")}</h2>
                <input
                  className="form-control form-control-sm ms-auto"
                  style={{ maxWidth: 240 }}
                  placeholder={t("Kërko lëndën...")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="table-responsive" style={{ maxHeight: 440 }}>
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="sticky-top bg-body">
                    <tr>
                      <th className="ps-4">{t("Kodi")}</th>
                      <th>{t("Lënda")}</th>
                      <th>{t("Drejtimi")}</th>
                      <th>{t("Viti")}</th>
                      <th className="text-end pe-4">{t("Studentë")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses.map((c) => (
                      <tr key={c.code}>
                        <td className="ps-4 fw-semibold">{c.code}</td>
                        <td>{c.name}</td>
                        <td>{c.program || "–"}</td>
                        <td>{c.year || "–"}</td>
                        <td className="text-end pe-4">{c.students}</td>
                      </tr>
                    ))}
                    {courses.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center text-body-secondary py-4">
                          {batch ? t("Asnjë lëndë nuk u gjet.") : t("Ende nuk ka të dhëna. Importoni një CSV ose përdorni gjeneruesin.")}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="col-xl-4">
            <div className="card">
              <div className="card-head">
                <i className="bi bi-clock-history" />
                <h2>{t("Importet e fundit")}</h2>
                <button className="btn btn-sm btn-outline-danger ms-auto" disabled={deleting !== null || (summary?.history.length ?? 0) === 0}
                  onClick={removeAll} title={t("Fshi të gjitha importet dhe oraret")}>
                  {deleting === "all" ? <span className="spinner-border spinner-border-sm" /> : (<><i className="bi bi-trash me-1" />{t("Fshi të gjitha")}</>)}
                </button>
              </div>
              <ul className="list-group list-group-flush">
                {(summary?.history ?? []).map((b: Batch, i) => (
                  <li key={b.id} className="list-group-item px-4 py-3">
                    <div className="d-flex align-items-center gap-2">
                      <i className={`bi ${b.source === "csv" ? "bi-filetype-csv" : "bi-shuffle"} text-maroon`} />
                      <span className="fw-semibold text-truncate">{b.fileName ?? SOURCE_LABEL[b.source]}</span>
                      <span className="ms-auto d-flex align-items-center gap-1">
                        {summary?.publishedBatchId === b.id && <span className="badge text-bg-primary">{t("Publikuar")}</span>}
                        {i === 0 && <span className="badge text-bg-success">{t("Aktiv")}</span>}
                        <button className="btn btn-sm btn-link text-danger p-0 ms-1" disabled={deleting !== null}
                          onClick={() => removeBatch(b)} title={t("Fshi importin")} aria-label={t("Fshi importin {0}", [b.fileName ?? b.id])}>
                          {deleting === b.id ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-trash" />}
                        </button>
                      </span>
                    </div>
                    <div className="small text-body-secondary">
                      {b.enrollments} {t("paraqitje ·")} {b.students} {t("studentë ·")} {b.courses} {t("lëndë ·")} {formatDateTime(b.createdAt)}
                    </div>
                  </li>
                ))}
                {(summary?.history.length ?? 0) === 0 && (
                  <li className="list-group-item px-4 py-3 small text-body-secondary">{t("Asnjë import ende.")}</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function ImportReportView({ report }: { report: ImportReport }) {
  return (
    <div className="mt-3">
      <div className={`alert ${report.imported > 0 ? "alert-success" : "alert-danger"} small mb-2`}>
        <strong>{report.fileName}:</strong> {report.imported} {t("paraqitje u importuan nga")} {report.dataRows} {t("rreshta")}
        {report.duplicates > 0 && t(" · {0} dublikata u anashkaluan", [report.duplicates])}
        {report.errorCount > 0 && t(" · {0} rreshta me gabime", [report.errorCount])}
        {t(" · ndarësi \"{0}\"{1}", [report.delimiter, report.hasHeader ? ", me kokë" : ", pa kokë"])}
      </div>
      {report.merged.length > 0 && (
        <div className="alert alert-warning small mb-2">
          <i className="bi bi-intersect me-1" />
          {t("Lëndët me emër të njëjtë në të njëjtin drejtim u bashkuan në një provim të vetëm:")}
          <ul className="mb-0 mt-1">
            {report.merged.map((m) => (
              <li key={m.code}><strong>{m.name}</strong> · {m.code} ← {m.codes.join(", ")}</li>
            ))}
          </ul>
        </div>
      )}
      {report.errors.length > 0 && (
        <div className="table-responsive border rounded" style={{ maxHeight: 200 }}>
          <table className="table table-sm small mb-0">
            <thead className="sticky-top bg-body">
              <tr>
                <th style={{ width: 80 }}>{t("Rreshti")}</th>
                <th>{t("Gabimi")}</th>
              </tr>
            </thead>
            <tbody>
              {report.errors.map((e) => (
                <tr key={e.line}>
                  <td>{e.line}</td>
                  <td className="text-danger">{tr(e.message)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
