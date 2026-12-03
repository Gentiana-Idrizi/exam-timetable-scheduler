import { t } from "../i18n";
const PALETTE = [
  "#2e6fd8", "#e0892b", "#2f9e6a", "#c0392b", "#7b52c7", "#159aa4",
  "#d4a017", "#d1457a", "#5a6b7d", "#7aa82b", "#a0522d", "#3f51b5",
];

export function slotColor(slot: number): string {
  if (slot < PALETTE.length) return PALETTE[slot];
  const hue = Math.round((slot * 137.508) % 360);
  return `hsl(${hue} 62% 46%)`;
}

export function slotLabel(slot: number): string {
  return `T${slot + 1}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "–";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "–";
  return `${formatDate(value)} ${value.slice(11, 16)}`;
}

export function formatMs(ms: number): string {
  if (ms < 1) return `${(ms * 1000).toFixed(0)} µs`;
  return `${ms.toFixed(2)} ms`;
}

export function nextMonday(from = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const day = d.getDay();
  const add = day === 1 ? 0 : (8 - day) % 7 || 7;
  d.setDate(d.getDate() + add);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const ALGORITHM_LABELS: Record<string, string> = {
  dsatur: "DSatur",
  greedy: "Greedy",
  "welsh-powell": t("Greedy (Welsh–Powell)"),
  welshPowell: t("Greedy (Welsh–Powell)"),
};

export function downloadText(fileName: string, content: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob(["﻿" + content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
