import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { ScheduleDetail } from "../api/types";
import { formatDate } from "./slots";
import { t, locale } from "../i18n";

const MAROON: [number, number, number] = [143, 18, 25];

export function downloadSchedulePdf(schedule: ScheduleDetail, options: { onlyCodes?: string[] | null; heading?: string } = {}) {
  const allowed = options.onlyCodes ? new Set(options.onlyCodes) : null;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(...MAROON);
  doc.rect(0, 0, pageWidth, 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text(options.heading ?? t("Orari i provimeve"), 14, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(t("Universiteti i Prishtinës · Fakulteti i Inxhinierisë Elektrike dhe Kompjuterike"), 14, 19);

  const statusText = schedule.status === "published" ? t("I publikuar") : t("Draft");
  doc.setFontSize(9);
  doc.text(t("{0} · Orari #{1}", [statusText, schedule.id]), pageWidth - 14, 12, { align: "right" });

  doc.setTextColor(40, 40, 40);
  doc.setFontSize(10);
  const myCount = allowed ? schedule.timetable.reduce((n, s) => n + s.courses.filter((c) => allowed.has(c.code)).length, 0) : 0;
  const summary = [
    t("Periudha: {0} – {1}", [formatDate(schedule.firstDate), formatDate(schedule.lastDate)]),
    ...(allowed
      ? [t("Provimet e mia: {0}", [myCount])]
      : [t("Termine: {0}", [schedule.slots]), t("Lëndë: {0}", [schedule.dataset.courses]), t("Studentë: {0}", [schedule.dataset.students])]),
    schedule.validation.valid ? t("Konflikte: 0 (asnjë student nuk ka dy provime njëkohësisht)") : t("Konflikte: {0}", [schedule.validation.conflicts]),
  ];
  doc.text(summary.join("     "), 14, 34);

  const body: string[][] = [];
  const slotOfRow: number[] = [];
  for (const slot of schedule.timetable) {
    const courses = allowed ? slot.courses.filter((c) => allowed.has(c.code)) : slot.courses;
    courses.forEach((course, i) => {
      body.push([
        i === 0 ? slot.label : "",
        i === 0 ? formatDate(slot.date) : "",
        i === 0 ? t(slot.weekday) : "",
        i === 0 ? slot.time : "",
        course.code,
        course.name,
        String(course.students),
      ]);
      slotOfRow.push(slot.slot);
    });
  }

  autoTable(doc, {
    startY: 39,
    head: [[t("Termini"), t("Data"), t("Dita"), t("Ora"), t("Kodi"), t("Lënda"), t("Studentë")]],
    body,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 9, cellPadding: 2, lineColor: [225, 228, 234], lineWidth: 0.2 },
    headStyles: { fillColor: MAROON, textColor: 255, fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: 18, fontStyle: "bold" },
      1: { cellWidth: 24 },
      2: { cellWidth: 24 },
      3: { cellWidth: 16 },
      4: { cellWidth: 26 },
      6: { cellWidth: 20, halign: "right" },
    },
    didParseCell: (data) => {
      if (data.section === "body" && slotOfRow[data.row.index] % 2 === 1) {
        data.cell.styles.fillColor = [246, 247, 250];
      }
    },
    didDrawPage: () => {
      const h = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(130, 130, 130);
      doc.text(t("Gjeneruar më {0} · Orari i Provimeve", [new Date().toLocaleDateString(locale)]), 14, h - 8);
      doc.text(t("Faqja {0}", [doc.getNumberOfPages()]), pageWidth - 14, h - 8, { align: "right" });
    },
  });

  doc.save(`${allowed ? "provimet-e-mia" : "orari-i-provimeve"}-${schedule.firstDate ?? schedule.id}.pdf`);
}
