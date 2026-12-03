import { useEffect, useRef, useState } from "react";
import { lang, setLang, type Lang } from "../i18n";

const OPTIONS: { code: Lang; label: string }[] = [
  { code: "sq", label: "Shqip" },
  { code: "en", label: "English" },
];

export default function LangSwitch({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (code: Lang) => {
    setOpen(false);
    setLang(code);
  };

  return (
    <div ref={ref} className={`dropdown lang-switch ${className}`}>
      <button
        type="button"
        className={`btn lang-switch__toggle d-inline-flex align-items-center gap-2${open ? " show" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Gjuha / Language"
      >
        <img src={`/flags/${lang}.svg`} alt="" width={22} height={16} className="lang-switch__flag" />
        <span className="fw-semibold small">{lang.toUpperCase()}</span>
        <i className="bi bi-chevron-down lang-switch__chevron" />
      </button>

      <div className={`dropdown-menu shadow border-0 p-2 lang-switch__menu${open ? " show" : ""}`} role="menu">
        <h6 className="dropdown-header d-flex align-items-center gap-2 text-body fw-bold px-2">
          <i className="bi bi-translate text-primary" />
          Gjuha / Language
        </h6>
        <hr className="dropdown-divider" />
        {OPTIONS.map(({ code, label }) => (
          <button
            key={code}
            type="button"
            role="menuitemradio"
            aria-checked={lang === code}
            className={`dropdown-item d-flex align-items-center gap-3 rounded-3 py-2${lang === code ? " active" : ""}`}
            onClick={() => choose(code)}
          >
            <img src={`/flags/${code}.svg`} alt="" width={28} height={20} className="lang-switch__flag" />
            <span className="flex-grow-1">{label}</span>
            {lang === code && <i className="bi bi-check-lg" />}
          </button>
        ))}
      </div>
    </div>
  );
}
