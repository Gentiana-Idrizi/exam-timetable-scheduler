import type { TimetableSlot } from "../api/types";
import { formatDate, slotColor } from "../utils/slots";
import { t } from "../i18n";

interface Props {
  timetable: TimetableSlot[];
  filter?: string;
  onlyCodes?: string[] | null;
  emptyMessage?: string;
}

export default function TimetableTable({ timetable, filter = "", onlyCodes = null, emptyMessage }: Props) {
  const q = filter.trim().toLowerCase();
  const allowed = onlyCodes ? new Set(onlyCodes) : null;
  const rows = timetable
    .map((slot) => ({
      ...slot,
      courses: slot.courses.filter(
        (c) =>
          (!allowed || allowed.has(c.code)) &&
          (!q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)),
      ),
    }))
    .filter((slot) => slot.courses.length > 0);

  if (rows.length === 0) {
    return (
      <div className="text-center text-body-secondary py-4">
        {q ? t("Asnjë lëndë nuk përputhet me kërkimin.") : emptyMessage ?? t("Nuk ka provime për t'u shfaqur.")}
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table timetable align-middle mb-0">
        <thead>
          <tr>
            <th style={{ width: 90 }}>{t("Termini")}</th>
            <th style={{ width: 170 }}>{t("Data")}</th>
            <th style={{ width: 80 }}>{t("Ora")}</th>
            <th>{t("Lëndët")}</th>
            <th className="text-end" style={{ width: 100 }}>{t("Studentë")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((slot) => (
            <tr key={slot.slot}>
              <td>
                <span className="slot-chip" style={{ background: slotColor(slot.slot) }}>{slot.label}</span>
              </td>
              <td>
                <div className="fw-semibold">{formatDate(slot.date)}</div>
                <div className="small text-body-secondary">{t(slot.weekday)}</div>
              </td>
              <td className="fw-semibold">{slot.time}</td>
              <td>
                {slot.courses.map((c) => (
                  <span key={c.code} className="course-pill" style={{ color: slotColor(slot.slot) }}>
                    <strong>{c.name}</strong>
                    <span>{c.code} · {c.students} {t("studentë")}</span>
                  </span>
                ))}
              </td>
              <td className="text-end fw-semibold">{slot.courses.reduce((sum, c) => sum + c.students, 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
