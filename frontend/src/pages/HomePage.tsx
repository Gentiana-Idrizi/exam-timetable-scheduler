import { Link } from "react-router-dom";
import PublicFooter from "../components/PublicFooter";
import PublicNavbar from "../components/PublicNavbar";
import { lang, t } from "../i18n";

const FEATURES = [
  { icon: "bi-filetype-csv", eyebrow: t("Hyrja e të dhënave"), title: t("Importimi i paraqitjeve nga CSV") },
  { icon: "bi-diagram-3", eyebrow: t("Modelimi"), title: t("Grafi i konflikteve ndërmjet lëndëve") },
  { icon: "bi-send-check", eyebrow: t("Rezultati"), title: t("Publikimi i orarit për studentët") },
];

const STEPS = [
  {
    icon: "bi-upload",
    eyebrow: t("Importimi"),
    title: t("Paraqitjet e provimeve"),
    text: t("Administrata ngarkon skedarin CSV me studentët dhe lëndët e paraqitura. Të dhënat validohen dhe ruhen."),
  },
  {
    icon: "bi-bezier2",
    eyebrow: t("Grafi"),
    title: t("Gjetja e konflikteve"),
    text: t("Dy lëndë janë në konflikt nëse kanë të paktën një student të përbashkët: lëndët janë nyje, konfliktet brinjë."),
  },
  {
    icon: "bi-palette2",
    eyebrow: t("Algoritmi"),
    title: t("Ngjyrosja me DSatur"),
    text: t("Çdo ngjyrë është një termin. DSatur zgjedh në çdo hap lëndën më të kufizuar dhe i jep terminin më të vogël të lirë."),
  },
  {
    icon: "bi-calendar2-week",
    eyebrow: t("Orari"),
    title: t("Data, ora dhe publikimi"),
    text: t("Terminet marrin datë e orë, orari kontrollohet, shkarkohet në PDF dhe publikohet për studentët e stafin."),
  },
];

export default function HomePage() {
  return (
    <>
      <PublicNavbar />

      <section className="hero">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <span className="hero__pill">
                <i className="bi bi-mortarboard" /> {t("Universiteti i Prishtinës · FIEK")}
              </span>
              <h1 className="hero__title">
                {lang === "en" ? <>Exam timetables <em>without conflicts</em>, in seconds</> : <>Orari i provimeve <em>pa konflikte</em>, në pak sekonda</>}
              </h1>
              <p className="hero__lead">
                {t("Platformë në ueb që e shndërron caktimin e orarit të provimeve në problemin e ngjyrosjes së grafit dhe e zgjidh me algoritmin DSatur, që asnjë student të mos ketë dy provime në të njëjtin termin.")}
              </p>
              <div className="d-grid d-sm-flex gap-2 mt-4">
                <Link to="/hyrja" className="btn btn-primary btn-lg px-4">
                  <i className="bi bi-box-arrow-in-right me-2" />
                  {t("Hyr në sistem")}
                </Link>
                <Link to="/si-funksionon" className="btn btn-outline-secondary btn-lg px-4">
                  {t("Si funksionon")}
                </Link>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="hero__photo">
                <span className="hero__badge">
                  <span className="dot" /> {t("Algoritmi DSatur")}
                </span>
                <div className="hero__caption">
                  <i className="bi bi-building" />
                  <div>
                    <div className="fw-semibold">{t("Universiteti i Prishtinës")}</div>
                    <div className="small text-body-secondary">{t("Fakulteti i Inxhinierisë Elektrike dhe Kompjuterike")}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="feature-band">
        <div className="container">
          <div className="row g-3">
            {FEATURES.map((f) => (
              <div className="col-md-4" key={f.title}>
                <div className="feature-row">
                  <span className="feature-row__icon">
                    <i className={`bi ${f.icon}`} />
                  </span>
                  <div>
                    <small>{f.eyebrow}</small>
                    <strong>{f.title}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="stats-band" id="algoritmi">
        <div className="container">
          <div className="d-flex flex-wrap align-items-end gap-3 mb-4">
            <div className="me-auto">
              <h2 className="text-white mb-1">{t("Çfarë garanton aplikacioni")}</h2>
              <p className="opacity-75 mb-0">{t("Rezultati kontrollohet automatikisht pas çdo gjenerimi.")}</p>
            </div>
            <Link to="/algoritmi" className="btn btn-outline-light">
              {t("Si funksionon DSatur")} <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>
          <div className="row g-4">
            {[
              { icon: "bi-shield-check", value: "0", label: t("Konflikte në orar") },
              { icon: "bi-lightning-charge", value: "DSatur", label: t("Algoritmi kryesor") },
              { icon: "bi-bar-chart", value: "vs Greedy", label: t("Krahasimi i performancës") },
              { icon: "bi-file-earmark-pdf", value: "PDF", label: t("Shkarkimi i orarit") },
            ].map((s) => (
              <div className="col-6 col-lg-3 stats-band__item" key={s.label}>
                <i className={`bi ${s.icon}`} />
                <div className="stats-band__value">{s.value}</div>
                <div className="stats-band__label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-5 bg-body" id="si-funksionon">
        <div className="container py-lg-4">
          <div className="text-center mb-5">
            <div className="eyebrow mb-2">{t("Hap pas hapi")}</div>
            <h2 className="display-6">{t("Si funksionon")}</h2>
            <p className="text-body-secondary mx-auto" style={{ maxWidth: 560 }}>
              {t("Nga paraqitjet e provimeve deri te orari i publikuar, në katër hapa.")}
            </p>
          </div>
          <div className="row g-4">
            {STEPS.map((step, i) => (
              <div className="col-md-6 col-lg-3" key={step.title}>
                <div className="step-card">
                  <span className="step-card__no">{String(i + 1).padStart(2, "0")}</span>
                  <span className="step-card__icon">
                    <i className={`bi ${step.icon}`} />
                  </span>
                  <div className="eyebrow mb-1" style={{ color: "#8a93a3" }}>
                    {step.eyebrow}
                  </div>
                  <h3>{step.title}</h3>
                  <p className="text-body-secondary small mb-0">{step.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-5">
            <Link to="/si-funksionon" className="btn btn-primary px-4">
              {t("Lexo më shumë")} <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </>
  );
}
