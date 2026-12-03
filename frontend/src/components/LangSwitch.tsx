import { lang, setLang, type Lang } from "../i18n";

const OPTIONS: { code: Lang; label: string }[] = [
  { code: "sq", label: "Shqip" },
  { code: "en", label: "English" },
];

export default function LangSwitch({ className = "" }: { className?: string }) {
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label="Language">
      {OPTIONS.map(({ code, label }) => (
        <button
          key={code}
          type="button"
          className={`lang-switch__btn${lang === code ? " is-active" : ""}`}
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          title={label}
        >
          <img src={`/flags/${code}.svg`} alt={label} width={24} height={17} />
        </button>
      ))}
    </div>
  );
}
