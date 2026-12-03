import type { SolveResponse } from "../api/types";
import { formatMs } from "../utils/slots";
import { t } from "../i18n";

const LABELS: Record<string, { name: string; text: string }> = {
  dsatur: { name: "DSatur", text: t("Zgjedh në çdo hap lëndën me saturimin më të madh.") },
  greedy: { name: "Greedy", text: t("Lëndët merren sipas renditjes në të dhëna.") },
  "welsh-powell": { name: "Greedy (Welsh–Powell)", text: t("Greedy me lëndët e renditura sipas shkallës zbritëse.") },
};

export default function AlgorithmComparison({ results }: { results: SolveResponse["results"] }) {
  const list = [results.dsatur, results.greedy, results.welshPowell];
  const minSlots = Math.min(...list.map((r) => r.slots));
  const maxSlots = Math.max(...list.map((r) => r.slots));
  const maxTime = Math.max(...list.map((r) => r.timeMs), 0.0001);

  return (
    <div className="row g-3">
      {list.map((r) => {
        const meta = LABELS[r.algorithm] ?? { name: r.algorithm, text: "" };
        const best = r.slots === minSlots;
        return (
          <div className="col-md-4" key={r.algorithm}>
            <div className={`card h-100 ${best ? "border border-2 border-success" : ""}`}>
              <div className="card-body p-4">
                <div className="d-flex align-items-center mb-2">
                  <h3 className="h5 mb-0">{meta.name}</h3>
                  {best && <span className="badge text-bg-success ms-auto">{t("Më pak termine")}</span>}
                </div>
                <p className="small text-body-secondary">{meta.text}</p>

                <div className="d-flex justify-content-between small mb-1">
                  <span>{t("Termine")}</span>
                  <strong>{r.slots}</strong>
                </div>
                <div className="compare-bar mb-3">
                  <div style={{ width: `${(r.slots / maxSlots) * 100}%`, background: best ? "#23905c" : "#8f1219" }} />
                </div>

                <div className="d-flex justify-content-between small mb-1">
                  <span>{t("Koha e ekzekutimit")}</span>
                  <strong>{formatMs(r.timeMs)}</strong>
                </div>
                <div className="compare-bar mb-3">
                  <div style={{ width: `${(r.timeMs / maxTime) * 100}%`, background: "#2e6fd8" }} />
                </div>

                <div className={`small fw-semibold ${r.valid ? "text-success" : "text-danger"}`}>
                  <i className={`bi ${r.valid ? "bi-check-circle-fill" : "bi-x-circle-fill"} me-1`} />
                  {r.valid ? t("Pa konflikte") : `${r.conflicts} konflikte`}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
