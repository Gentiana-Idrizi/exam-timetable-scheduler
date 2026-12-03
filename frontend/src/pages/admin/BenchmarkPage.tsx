import { useState } from "react";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import { api } from "../../api/client";
import type { BenchmarkResponse } from "../../api/types";
import PageHead from "../../components/PageHead";
import { downloadText } from "../../utils/slots";
import { t } from "../../i18n";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Tooltip, Legend);

const DEFAULT_SCENARIOS = [
  { courses: 20, students: 200 },
  { courses: 40, students: 600 },
  { courses: 60, students: 1200 },
  { courses: 80, students: 2000 },
  { courses: 120, students: 4000 },
  { courses: 160, students: 6000 },
  { courses: 200, students: 8000 },
];

const SERIES = [
  { key: "dsatur", label: "DSatur", color: "#8f1219" },
  { key: "greedy", label: "Greedy", color: "#2e6fd8" },
  { key: "welshPowell", label: "Welsh–Powell", color: "#d99a1e" },
] as const;

export default function BenchmarkPage() {
  const [scenarios, setScenarios] = useState(DEFAULT_SCENARIOS);
  const [repeats, setRepeats] = useState(5);
  const [result, setResult] = useState<BenchmarkResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setRunning(true);
    setError(null);
    try {
      setResult(await api.benchmark(scenarios, repeats));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Krahasimi dështoi."));
    } finally {
      setRunning(false);
    }
  }

  function update(i: number, key: "courses" | "students", value: number) {
    setScenarios((list) => list.map((s, j) => (j === i ? { ...s, [key]: value } : s)));
  }

  function exportCsv() {
    if (!result) return;
    const header = "lende;studente;paraqitje;brinje;dendesia;dsatur_termine;greedy_termine;welsh_powell_termine;dsatur_ms;greedy_ms;welsh_powell_ms;dsatur_me_mire_se_greedy";
    const lines = result.rows.map((r) =>
      [
        r.courses, r.students, r.enrollments, r.edges, r.density,
        r.dsatur.avgSlots, r.greedy.avgSlots, r.welshPowell.avgSlots,
        r.dsatur.avgTimeMs, r.greedy.avgTimeMs, r.welshPowell.avgTimeMs,
        `${r.dsaturBetterThanGreedy}/${r.repeats}`,
      ].join(";"),
    );
    downloadText("krahasimi-dsatur-greedy.csv", [header, ...lines].join("\n"));
  }

  const labels = result?.rows.map((r) => t("{0} lëndë / {1} st.", [r.courses, r.students])) ?? [];
  const slotsData = {
    labels,
    datasets: SERIES.map((s) => ({
      label: s.label,
      data: result?.rows.map((r) => r[s.key].avgSlots) ?? [],
      backgroundColor: s.color,
      borderRadius: 4,
    })),
  };
  const timeData = {
    labels,
    datasets: SERIES.map((s) => ({
      label: s.label,
      data: result?.rows.map((r) => r[s.key].avgTimeMs) ?? [],
      borderColor: s.color,
      backgroundColor: s.color,
      tension: 0.25,
    })),
  };
  const options = (yTitle: string): ChartOptions<"bar" | "line"> => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: "bottom" } },
    scales: { y: { beginAtZero: true, title: { display: true, text: yTitle } } },
  });

  return (
    <>
      <PageHead
        title={t("Krahasimi i algoritmeve")}
        subtitle={t("DSatur kundrejt Greedy sipas numrit të termineve dhe kohës së ekzekutimit, në skenarë me numër të ndryshëm lëndësh dhe studentësh.")}
      />
      <div className="app-content">
        <div className="card mb-4">
          <div className="card-head">
            <i className="bi bi-sliders" />
            <h2>{t("Skenarët")}</h2>
          </div>
          <div className="card-body p-4">
            <div className="row g-2 mb-3">
              {scenarios.map((s, i) => (
                <div className="col-md-6 col-xl-4" key={i}>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text">#{i + 1}</span>
                    <input type="number" className="form-control" min={2} max={400} value={s.courses}
                      onChange={(e) => update(i, "courses", Number(e.target.value))} aria-label={t("Lëndë")} />
                    <span className="input-group-text">{t("lëndë")}</span>
                    <input type="number" className="form-control" min={1} max={20000} value={s.students}
                      onChange={(e) => update(i, "students", Number(e.target.value))} aria-label={t("Studentë")} />
                    <span className="input-group-text">{t("studentë")}</span>
                    <button className="btn btn-outline-secondary" onClick={() => setScenarios((l) => l.filter((_, j) => j !== i))}
                      disabled={scenarios.length <= 1} aria-label={t("Hiq skenarin")}>
                      <i className="bi bi-x" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <button className="btn btn-outline-secondary btn-sm" disabled={scenarios.length >= 12}
                onClick={() => setScenarios((l) => [...l, { courses: 100, students: 3000 }])}>
                <i className="bi bi-plus-lg me-1" />{t("Shto skenar")}
              </button>
              <label className="small ms-md-3">{t("Përsëritje për skenar")}</label>
              <select className="form-select form-select-sm w-auto" value={repeats} onChange={(e) => setRepeats(Number(e.target.value))}>
                {[1, 3, 5, 10].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <button className="btn btn-primary ms-auto" onClick={run} disabled={running}>
                {running ? <span className="spinner-border spinner-border-sm" /> : (<><i className="bi bi-play-circle me-2" />{t("Ekzekuto krahasimin")}</>)}
              </button>
            </div>
            <div className="form-text mt-2">
              {t("Për çdo skenar gjenerohen")} {repeats} {t("grupe të dhënash (seed 1…")}{repeats}{t("); secili algoritëm zgjidh të njëjtin graf. Koha është minimumi i tri ekzekutimeve.")}
            </div>
            {error && <div className="alert alert-danger small mt-3 mb-0">{error}</div>}
          </div>
        </div>

        {result && (
          <>
            <div className="row g-4 mb-4">
              <div className="col-xl-6">
                <div className="card h-100">
                  <div className="card-head"><i className="bi bi-bar-chart" /><h2>{t("Numri mesatar i termineve (më pak = më mirë)")}</h2></div>
                  <div className="card-body" style={{ height: 340 }}>
                    <Bar data={slotsData} options={options(t("Termine")) as ChartOptions<"bar">} />
                  </div>
                </div>
              </div>
              <div className="col-xl-6">
                <div className="card h-100">
                  <div className="card-head"><i className="bi bi-graph-up" /><h2>{t("Koha mesatare e ekzekutimit")}</h2></div>
                  <div className="card-body" style={{ height: 340 }}>
                    <Line data={timeData} options={options(t("Milisekonda")) as ChartOptions<"line">} />
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <i className="bi bi-table" />
                <h2>{t("Rezultatet")}</h2>
                <span className="small text-body-secondary">{t("PHP")} {result.phpVersion} · {result.totalMs} ms gjithsej</span>
                <button className="btn btn-outline-secondary btn-sm ms-auto" onClick={exportCsv}>
                  <i className="bi bi-download me-1" />{t("Eksporto CSV")}
                </button>
              </div>
              <div className="table-responsive">
                <table className="table align-middle mb-0 small text-nowrap">
                  <thead>
                    <tr>
                      <th className="ps-4" rowSpan={2}>{t("Lëndë")}</th>
                      <th rowSpan={2}>{t("Studentë")}</th>
                      <th rowSpan={2}>{t("Konflikte (brinjë)")}</th>
                      <th rowSpan={2}>{t("Dendësia")}</th>
                      <th colSpan={3} className="text-center border-start">{t("Termine (mesatarja)")}</th>
                      <th colSpan={3} className="text-center border-start">{t("Koha (ms)")}</th>
                      <th rowSpan={2} className="border-start pe-4">{t("DSatur < Greedy")}</th>
                    </tr>
                    <tr>
                      {SERIES.map((s) => <th key={`s-${s.key}`} className={s.key === "dsatur" ? "border-start" : ""}>{s.label}</th>)}
                      {SERIES.map((s) => <th key={`t-${s.key}`} className={s.key === "dsatur" ? "border-start" : ""}>{s.label}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((r) => {
                      const best = Math.min(r.dsatur.avgSlots, r.greedy.avgSlots, r.welshPowell.avgSlots);
                      return (
                        <tr key={`${r.courses}-${r.students}`}>
                          <td className="ps-4 fw-semibold">{r.courses}</td>
                          <td>{r.students}</td>
                          <td>{r.edges}</td>
                          <td>{(r.density * 100).toFixed(1)}%</td>
                          {SERIES.map((s) => (
                            <td key={`s-${s.key}`} className={`${s.key === "dsatur" ? "border-start" : ""} ${r[s.key].avgSlots === best ? "fw-bold text-success" : ""}`}>
                              {r[s.key].avgSlots}
                              <span className="text-body-tertiary"> ({r[s.key].minSlots}–{r[s.key].maxSlots})</span>
                            </td>
                          ))}
                          {SERIES.map((s) => (
                            <td key={`t-${s.key}`} className={s.key === "dsatur" ? "border-start" : ""}>{r[s.key].avgTimeMs.toFixed(3)}</td>
                          ))}
                          <td className="border-start pe-4">{r.dsaturBetterThanGreedy}/{r.repeats}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="card-body small text-body-secondary border-top">
                {t("Të gjitha oraret e gjeneruara u verifikuan pa konflikte:")}{" "}
                {result.rows.every((r) => r.dsatur.allValid && r.greedy.allValid && r.welshPowell.allValid) ? t("po ✓") : "jo"}{t(". DSatur zakonisht përdor më pak termine, ndërsa Greedy është më i shpejtë sepse nuk rillogarit saturimin në çdo hap.")}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
