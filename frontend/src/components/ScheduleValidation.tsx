import type { ScheduleDetail } from "../api/types";
import { formatDate } from "../utils/slots";
import { t } from "../i18n";

export default function ScheduleValidation({ schedule }: { schedule: ScheduleDetail }) {
  const v = schedule.validation;
  return (
    <div className={`alert ${v.valid ? "alert-success" : "alert-danger"} d-flex gap-3 align-items-start mb-0`}>
      <i className={`bi ${v.valid ? "bi-shield-check" : "bi-shield-exclamation"} fs-4`} />
      <div>
        <div className="fw-semibold">
          {v.valid ? t("Nuk ekziston asnjë konflikt") : t("U gjetën {0} konflikte dhe {1} lëndë pa termin", [v.conflicts, v.unassigned])}
        </div>
        <div className="small">
          {schedule.slots} {t("termine në")} {schedule.days ?? 0} {t("ditë ·")} {schedule.dataset.courses} {t("lëndë ·")} {schedule.dataset.students} {t("studentë ·")}{" "}
          {formatDate(schedule.firstDate)} – {formatDate(schedule.lastDate)}
          {v.valid && t(" · u kontrolluan të {0} çiftet e lëndëve në konflikt", [v.edges])}
        </div>
        <div className="small mt-1">
          {schedule.onePerDay ? (
            v.sameDayConflicts === 0
              ? <><i className="bi bi-person-check me-1" />{t("Asnjë student nuk ka më shumë se një provim në ditë.")}</>
              : <><i className="bi bi-exclamation-triangle me-1" />{v.sameDayConflicts} {t("çifte lëndësh me studentë të përbashkët bien në të njëjtën ditë.")}</>
          ) : (
            <><i className="bi bi-info-circle me-1" />{t("Rregulli \"një provim në ditë\" është i çaktivizuar ·")} {v.sameDayConflicts} {t("çifte lëndësh me studentë të përbashkët janë në të njëjtën ditë.")}</>
          )}
        </div>
      </div>
    </div>
  );
}
