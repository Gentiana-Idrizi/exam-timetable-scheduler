import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { api } from "../../api/client";
import type { Batch, SolveParams, VisualData } from "../../api/types";
import AlgorithmComparison from "../../components/AlgorithmComparison";
import ConflictGraphView, { type GraphLayout } from "../../components/graph/ConflictGraphView";
import PageHead from "../../components/PageHead";
import StatCard from "../../components/StatCard";
import TimetableTable from "../../components/TimetableTable";
import { formatDateTime, slotColor, slotLabel } from "../../utils/slots";
import { t, tr } from "../../i18n";

type Tab = "animation" | "timetable" | "comparison";
type Source = "db" | "demo";

const DEFAULT_PARAMS: SolveParams = { courses: 18, students: 250, programs: 3, years: 3, seed: 42 };
const SPEEDS = [
  { label: "0.5×", ms: 1800 },
  { label: "1×", ms: 1000 },
  { label: "2×", ms: 500 },
  { label: "4×", ms: 220 },
];

export default function VisualizerPage() {
  const [params, setParams] = useState<SolveParams>(DEFAULT_PARAMS);
  const [source, setSource] = useState<Source>("db");
  const [data, setData] = useState<VisualData | null>(null);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("animation");

  const [stepIndex, setStepIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1000);
  const [layout, setLayout] = useState<GraphLayout>("cose");
  const logRef = useRef<HTMLDivElement>(null);

  const steps = data?.results.dsatur.steps ?? [];
  const lastIndex = steps.length - 1;
  const current = stepIndex >= 0 ? steps[stepIndex] : null;
  const courseByCode = useMemo(() => new Map(data?.graph.nodes.map((n) => [n.code, n]) ?? []), [data]);

  const colors = useMemo(() => {
    const map: Record<string, number> = {};
    for (let i = 0; i <= stepIndex && i < steps.length; i++) map[steps[i].node] = steps[i].color;
    return map;
  }, [steps, stepIndex]);

  const usedSlots = useMemo(() => (Object.keys(colors).length ? Math.max(...Object.values(colors)) + 1 : 0), [colors]);

  useEffect(() => {
    if (!playing) return;
    if (stepIndex >= lastIndex) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setStepIndex((i) => i + 1), speed);
    return () => window.clearTimeout(id);
  }, [playing, stepIndex, lastIndex, speed]);

  useEffect(() => {
    logRef.current?.querySelector(".current")?.scrollIntoView({ block: "nearest" });
  }, [stepIndex]);

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    setPlaying(false);
    try {
      if (source === "db") {
        const result = await api.dataGraph();
        setBatch(result.batch);
        setData(result);
      } else {
        setBatch(null);
        setData(await api.solveDemo(params));
      }
      setStepIndex(-1);
      setTab("animation");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Gabim gjatë zgjidhjes."));
    } finally {
      setLoading(false);
    }
  }

  function setParam<K extends keyof SolveParams>(key: K, value: SolveParams[K]) {
    setParams((p) => ({ ...p, [key]: value }));
  }

  const goTo = (i: number) => {
    setPlaying(false);
    setStepIndex(Math.max(-1, Math.min(lastIndex, i)));
  };

  return (
    <>
      <PageHead
        title={t("Vizualizimi DSatur")}
        subtitle={t("Grafi i konflikteve ndërmjet lëndëve dhe zgjidhja me DSatur, hap pas hapi me shpjegimin e çdo vendimi.")}
      />

      <div className="app-content">
        <div className="card mb-4">
          <div className="card-head">
            <i className="bi bi-sliders" />
            <h2>{t("Burimi i të dhënave")}</h2>
            <div className="btn-group btn-group-sm ms-auto" role="group">
              <button type="button" className={`btn ${source === "db" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setSource("db")}>
                <i className="bi bi-database me-1" />{t("Të dhënat e importuara")}
              </button>
              <button type="button" className={`btn ${source === "demo" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setSource("demo")}>
                <i className="bi bi-shuffle me-1" />{t("Skenar testues")}
              </button>
            </div>
          </div>
          <form className="card-body p-4" onSubmit={handleSubmit}>
            {source === "db" ? (
              <div className="d-flex flex-wrap align-items-center gap-3">
                <p className="text-body-secondary small mb-0 me-auto">
                  {t("Ndërton grafin e konflikteve nga paraqitjet aktive në bazë (CSV-ja e importuar ose të dhënat e gjeneruara te “Të dhënat”) dhe e zgjidh me DSatur hap pas hapi.")}
                </p>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? <span className="spinner-border spinner-border-sm" /> : (<><i className="bi bi-diagram-3 me-2" />{t("Ngarko grafin")}</>)}
                </button>
              </div>
            ) : (
            <div className="row g-3 align-items-end">
              <div className="col-6 col-md-4 col-xl-2">
                <label className="form-label">{t("Lëndë")}</label>
                <input type="number" className="form-control" min={2} max={80} value={params.courses}
                  onChange={(e) => setParam("courses", Number(e.target.value))} />
              </div>
              <div className="col-6 col-md-4 col-xl-2">
                <label className="form-label">{t("Studentë")}</label>
                <input type="number" className="form-control" min={1} max={5000} value={params.students}
                  onChange={(e) => setParam("students", Number(e.target.value))} />
              </div>
              <div className="col-6 col-md-4 col-xl-2">
                <label className="form-label">{t("Drejtime")}</label>
                <select className="form-select" value={params.programs}
                  onChange={(e) => setParam("programs", Number(e.target.value))}>
                  {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="col-6 col-md-4 col-xl-2">
                <label className="form-label">{t("Vite studimi")}</label>
                <select className="form-select" value={params.years}
                  onChange={(e) => setParam("years", Number(e.target.value))}>
                  {[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="col-6 col-md-4 col-xl-2">
                <label className="form-label">{t("Seed")}</label>
                <input type="number" className="form-control" min={0} value={params.seed}
                  onChange={(e) => setParam("seed", Number(e.target.value))} />
              </div>
              <div className="col-6 col-md-4 col-xl-2 d-grid">
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? <span className="spinner-border spinner-border-sm" /> : (<><i className="bi bi-play-circle me-2" />{t("Gjenero")}</>)}
                </button>
              </div>
            </div>
            )}
            {error && <div className="alert alert-danger mt-3 mb-0 small"><i className="bi bi-exclamation-triangle me-2" />{error}</div>}
            {batch && data && (
              <div className="small text-body-secondary mt-3">
                <i className="bi bi-database me-1" />{batch.fileName ?? t("Të dhëna të gjeneruara")} {t("· importuar më")} {formatDateTime(batch.createdAt)}
                {data.graph.nodes.length > 120 && " · grafi është i madh; paraqitja “rreth” është më e shpejtë."}
              </div>
            )}
          </form>
        </div>

        {!data && !loading && (
          <div className="card">
            <div className="card-body text-center py-5 text-body-secondary">
              <i className="bi bi-diagram-3 display-5 d-block mb-3 text-maroon" />
              {source === "db" ? (<>{t("Kliko")} <strong>{t("Ngarko grafin")}</strong> {t("për të parë grafin e konflikteve të paraqitjeve të importuara.")}</>) : (<>{t("Zgjidh parametrat dhe kliko")} <strong>{t("Gjenero")}</strong> {t("për të krijuar një skenar testues.")}</>)}
            </div>
          </div>
        )}

        {data && (
          <>
            <div className="row g-3 mb-4">
              <div className="col-6 col-lg-3"><StatCard icon="bi-people" label={t("Studentë")} value={data.stats.students} /></div>
              <div className="col-6 col-lg-3"><StatCard icon="bi-journal-bookmark" label={t("Lëndë")} value={data.stats.courses} /></div>
              <div className="col-6 col-lg-3"><StatCard icon="bi-pencil-square" label={t("Paraqitje")} value={data.stats.enrollments} /></div>
              <div className="col-6 col-lg-3">
                <StatCard icon="bi-share" label={t("Konflikte (brinjë)")} value={data.stats.edges}
                  hint={t("Dendësia {0}% · shkalla max {1}", [(data.stats.density * 100).toFixed(0), data.stats.maxDegree])} />
              </div>
            </div>

            <div className="card">
              <div className="ets-tabs">
                <button className={tab === "animation" ? "active" : ""} onClick={() => setTab("animation")}>{t("Animimi DSatur")}</button>
                <button className={tab === "timetable" ? "active" : ""} onClick={() => setTab("timetable")}>{t("Orari (")}{data.results.dsatur.slots} {t("termine)")}</button>
                <button className={tab === "comparison" ? "active" : ""} onClick={() => setTab("comparison")}>{t("Krahasimi i algoritmeve")}</button>
              </div>

              {tab === "animation" && (
                <div className="row g-0">
                  <div className="col-xl-8 border-end">
                    <div className="player">
                      <button className="btn btn-light btn-icon" onClick={() => goTo(-1)} title={t("Fillimi")}><i className="bi bi-skip-start-fill" /></button>
                      <button className="btn btn-light btn-icon" onClick={() => goTo(stepIndex - 1)} title={t("Hapi para")}><i className="bi bi-caret-left-fill" /></button>
                      <button
                        className="btn btn-primary btn-icon"
                        onClick={() => {
                          if (stepIndex >= lastIndex) setStepIndex(-1);
                          setPlaying((p) => !p);
                        }}
                        title={playing ? t("Ndal") : t("Luaj")}
                      >
                        <i className={`bi ${playing ? "bi-pause-fill" : "bi-play-fill"}`} />
                      </button>
                      <button className="btn btn-light btn-icon" onClick={() => goTo(stepIndex + 1)} title={t("Hapi tjetër")}><i className="bi bi-caret-right-fill" /></button>
                      <button className="btn btn-light btn-icon" onClick={() => goTo(lastIndex)} title={t("Rezultati final")}><i className="bi bi-skip-end-fill" /></button>

                      <span className="player__counter ms-2">{t("Hapi")} {stepIndex + 1} / {steps.length}</span>
                      <div className="progress">
                        <div className="progress-bar" style={{ width: `${((stepIndex + 1) / Math.max(1, steps.length)) * 100}%` }} />
                      </div>

                      <select className="form-select form-select-sm w-auto" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} title={t("Shpejtësia")}>
                        {SPEEDS.map((s) => <option key={s.ms} value={s.ms}>{s.label}</option>)}
                      </select>
                      <select className="form-select form-select-sm w-auto" value={layout} onChange={(e) => setLayout(e.target.value as GraphLayout)} title={t("Paraqitja e grafit")}>
                        <option value="cose">{t("Paraqitja: forcë")}</option>
                        <option value="circle">{t("Paraqitja: rreth")}</option>
                        <option value="concentric">{t("Paraqitja: koncentrike")}</option>
                      </select>
                    </div>
                    <ConflictGraphView
                      nodes={data.graph.nodes}
                      edges={data.graph.edges}
                      colors={colors}
                      activeNode={current?.node ?? null}
                      layout={layout}
                      onNodeClick={(code) => {
                        const i = steps.findIndex((s) => s.node === code);
                        if (i >= 0) goTo(i);
                      }}
                    />
                  </div>

                  <div className="col-xl-4">
                    <div className="p-4 step-panel border-bottom">
                      {current ? (
                        <>
                          <div className="step-panel__course mb-3">
                            <span className="swatch" style={{ background: slotColor(current.color) }}>{slotLabel(current.color)}</span>
                            <div className="min-w-0">
                              <div className="fw-bold">{current.node}</div>
                              <div className="small text-body-secondary text-truncate">{courseByCode.get(current.node)?.name}</div>
                            </div>
                          </div>
                          <div className="step-panel__metrics mb-3">
                            <div><strong>{current.saturation}</strong><span>{t("Saturimi")}</span></div>
                            <div><strong>{current.uncoloredDegree}</strong><span>{t("Fqinjë pa termin")}</span></div>
                            <div><strong>{current.degree}</strong><span>{t("Shkalla")}</span></div>
                          </div>
                          <div className="step-panel__text">{tr(current.explanation)}</div>
                          {current.tiedWith.length > 0 && (
                            <div className="small text-body-secondary mt-2">
                              {t("Kandidatë me të njëjtin saturim:")} {current.tiedWith.join(", ")}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-body-secondary small">
                          <div className="fw-semibold text-body mb-1">{t("Gati për fillim")}</div>
                          {t("Asnjë lëndë nuk ka ende termin. Kliko")} <i className="bi bi-play-fill" /> {t("për të luajtur animimin ose")}
                          <i className="bi bi-caret-right-fill mx-1" />{t("për të ecur hap pas hapi. Mund të klikosh edhe një nyje në graf.")}
                        </div>
                      )}
                      <div className="mt-3 d-flex flex-wrap gap-1">
                        {Array.from({ length: usedSlots }, (_, s) => (
                          <span key={s} className="slot-chip" style={{ background: slotColor(s) }}>{slotLabel(s)}</span>
                        ))}
                      </div>
                    </div>
                    <div className="px-4 pt-3 pb-2 small fw-semibold text-body-secondary">{t("HAPAT E ALGORITMIT")}</div>
                    <div className="step-log pb-3" ref={logRef}>
                      {steps.map((s) => (
                        <button
                          key={s.index}
                          className={s.index === stepIndex ? "current" : s.index > stepIndex ? "future" : ""}
                          onClick={() => goTo(s.index)}
                        >
                          <span className="num">{s.index + 1}.</span>
                          <span className="flex-grow-1">{s.node}</span>
                          <span className="slot-chip" style={{ background: slotColor(s.color) }}>{slotLabel(s.color)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === "timetable" && (
                <div className="p-4">
                  <div className={`alert ${data.results.dsatur.valid ? "alert-success" : "alert-danger"} d-flex align-items-center gap-2`}>
                    <i className={`bi ${data.results.dsatur.valid ? "bi-shield-check" : "bi-shield-exclamation"} fs-5`} />
                    {data.results.dsatur.valid
                      ? t("Orari nuk ka asnjë konflikt: asnjë student nuk ka dy provime në të njëjtin termin. Gjithsej {0} termine.", [data.results.dsatur.slots])
                      : t("Kujdes: u gjetën {0} konflikte.", [data.results.dsatur.conflicts])}
                  </div>
                  <TimetableTable timetable={data.timetable} />
                </div>
              )}

              {tab === "comparison" && (
                <div className="p-4">
                  <p className="text-body-secondary">
                    {t("I njëjti graf zgjidhet me tre algoritme. Krahasimi i plotë me skenarë të shumtë dhe grafikë vjen te moduli “Krahasimi i algoritmeve”.")}
                  </p>
                  <AlgorithmComparison results={data.results} />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
