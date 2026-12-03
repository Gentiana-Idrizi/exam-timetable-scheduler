import { en, enPatterns } from "./en";

export type Lang = "sq" | "en";

const STORAGE_KEY = "lang";

function readLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "sq";
  } catch {
    return "sq";
  }
}

export const lang: Lang = readLang();

if (typeof document !== "undefined") document.documentElement.lang = lang;

export function setLang(next: Lang): void {
  if (next === lang) return;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    return;
  }
  window.location.reload();
}

function fill(text: string, vars?: ReadonlyArray<unknown>): string {
  if (!vars) return text;
  return text.replace(/\{(\d+)\}/g, (m, i: string) => (Number(i) < vars.length ? String(vars[Number(i)]) : m));
}

export function t(key: string, vars?: ReadonlyArray<unknown>): string {
  if (lang === "sq") return fill(key, vars);
  return fill(en[key] ?? key, vars);
}

const compiled = enPatterns.map(([sq, out]) => {
  const parts = sq.split(/\{(\d+)\}/);
  let source = "";
  const order: number[] = [];
  parts.forEach((part, i) => {
    if (i % 2 === 0) source += part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    else {
      source += "((?:(?!\\. [A-ZËÇ]).)+?)";
      order.push(Number(part));
    }
  });
  return { re: new RegExp(`^${source}$`, "s"), order, out };
});

export function tr(message: string): string {
  if (lang === "sq" || !message) return message;
  if (en[message]) return en[message];
  for (const { re, order, out } of compiled) {
    const m = re.exec(message);
    if (m) {
      const vars: string[] = [];
      order.forEach((index, i) => (vars[index] = tr(m[i + 1])));
      return fill(out, vars);
    }
  }
  const sentences = message.split(/(?<=[.!?])\s+(?=[A-ZËÇ])/);
  if (sentences.length > 1) return sentences.map(tr).join(" ");
  return message;
}

export const locale = lang === "en" ? "en-GB" : "sq-AL";
