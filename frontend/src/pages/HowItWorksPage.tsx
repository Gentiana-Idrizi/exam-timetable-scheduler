import { Link } from "react-router-dom";
import PublicPage from "../components/PublicPage";
import { lang, t } from "../i18n";

const TOC = [
  { id: "permbledhje", label: t("Përmbledhje") },
  { id: "rolet", label: t("Përdoruesit dhe rolet") },
  { id: "importi", label: t("1. Importi i paraqitjeve") },
  { id: "grafi", label: t("2. Grafi i konflikteve") },
  { id: "orari", label: t("3. Gjenerimi i orarit") },
  { id: "publikimi", label: t("4. Publikimi") },
  { id: "studentet", label: t("Për studentët dhe stafin") },
  { id: "pyetje", label: t("Pyetje të shpeshta") },
];

export default function HowItWorksPage() {
  return (
    <PublicPage
      eyebrow={t("Si funksionon")}
      title={lang === "en" ? <>How the <em>application</em> works</> : <>Si funksionon <em>aplikacioni</em></>}
      lead={t("Nga paraqitjet e provimeve deri te orari i publikuar: çfarë bën administrata, çfarë sheh studenti dhe si garantohet që asnjë student të mos ketë dy provime në të njëjtin termin.")}
      toc={TOC}
    >
      <section id="permbledhje">
        <h2>{t("Përmbledhje")}</h2>
        <p>
          {t("Pas mbylljes së paraqitjes së provimeve, fakulteti duhet të caktojë kur mbahet secili provim. Kufizimi kryesor është i thjeshtë:")} <strong>{t("një student nuk mund të jetë në dy provime njëkohësisht")}</strong>{t(". Aplikacioni e zgjidh këtë automatikisht dhe përpiqet që afati të përfundojë me sa më pak termine.")}
        </p>
        <div className="doc-steps">
          {[
            ["bi-upload", t("Importi"), t("CSV me paraqitjet")],
            ["bi-bezier2", t("Grafi"), t("Lëndët në konflikt")],
            ["bi-palette2", "DSatur", t("Caktimi i termineve")],
            ["bi-send-check", t("Publikimi"), t("Orari për studentët")],
          ].map(([icon, title, text], i) => (
            <div className="doc-steps__item" key={title}>
              <span className="doc-steps__no">{i + 1}</span>
              <i className={`bi ${icon}`} />
              <strong>{title}</strong>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="rolet">
        <h2>{t("Përdoruesit dhe rolet")}</h2>
        <div className="row g-3">
          <div className="col-md-6">
            <div className="doc-card h-100">
              <i className="bi bi-person-gear" />
              <h3>{t("Administrata e fakultetit")}</h3>
              <p className="mb-0">
                {t("Importon paraqitjet, gjeneron orarin, e kontrollon, e shkarkon në PDF dhe e publikon. Vetëm administratorët e autorizuar kanë qasje në këto veprime.")}
              </p>
            </div>
          </div>
          <div className="col-md-6">
            <div className="doc-card h-100">
              <i className="bi bi-people" />
              <h3>{t("Studentët dhe stafi")}</h3>
              <p className="mb-0">
                {t("Kyçen vetëm me email-in zyrtar të Universitetit të Prishtinës (")}<code>@student.uni-pr.edu</code> {t("ose")}{" "}
                <code>@uni-pr.edu</code>{t(") dhe shohin orarin e publikuar.")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="importi">
        <h2>{t("1. Importi i paraqitjeve")}</h2>
        <p>
          {t("Administratori ngarkon një skedar CSV, i cili mund të eksportohet p.sh. nga SEMS. Çdo rresht është një paraqitje: identifikuesi i studentit dhe kodi i lëndës. Emri i lëndës, drejtimi dhe viti janë opsionalë.")}
        </p>
        <pre className="doc-code">{`student_id;course_code;course_name
200719100024;IKS-201;Bazat e të dhënave
200719100024;IKS-202;Algoritmet
200719100031;IKS-201;Bazat e të dhënave`}</pre>
        <ul>
          <li>{t("Ndarësi mund të jetë presje (")}<code>,</code>{t(") ose pikëpresje (")}<code>;</code>{t("), siç e ruan Excel-i.")}</li>
          <li>{t("Rreshtat e gabuar raportohen me numrin e rreshtit; paraqitjet e dyfishta anashkalohen.")}</li>
          <li>{t("Pas importit shfaqet përmbledhja: numri i studentëve, lëndëve dhe paraqitjeve.")}</li>
          <li>{t("Për testim ekziston edhe një gjenerues që krijon paraqitje realiste sipas drejtimeve dhe viteve.")}</li>
        </ul>
      </section>

      <section id="grafi">
        <h2>{t("2. Grafi i konflikteve")}</h2>
        <p>
          {t("Nga paraqitjet ndërtohet një graf:")} <strong>{t("çdo lëndë është një nyje")}</strong>{t(", dhe dy lëndë lidhen me një brinjë nëse kanë")} <strong>{t("të paktën një student të përbashkët")}</strong>{t(". Lëndët e lidhura nuk mund të kenë provim në të njëjtin termin.")}
        </p>
        <p>
          {t("Kështu problemi i orarit bëhet problem i")} <em>{t("ngjyrosjes së grafit")}</em>{t(": çdo ngjyrë është një termin, dhe dy nyje fqinje duhet të kenë ngjyra të ndryshme. Si zgjidhet ky problem shpjegohet te")}{" "}
          <Link to="/algoritmi">{t("Algoritmi DSatur")}</Link>.
        </p>
      </section>

      <section id="orari">
        <h2>{t("3. Gjenerimi i orarit")}</h2>
        <ul>
          <li>{t("Administratori zgjedh datën e fillimit dhe oraret në ditë (p.sh. 09:00, 12:00 dhe 15:00).")}</li>
          <li>{t("Algoritmi DSatur u cakton lëndëve terminet T1, T2, T3, …")}</li>
          <li>{t("Kur aktivizohet rregulli “një provim në ditë”, çdo ngjyrë bëhet një ditë dhe lëndët e asaj dite ndahen nëpër oraret e ditës.")}</li>
          <li>
            {t("Terminet marrin datë dhe orë. Fundjavat dhe festat zyrtare të Kosovës kapërcehen automatikisht; Bajramet dhe ditët e tjera pa provime shtohen nga administratori.")}
          </li>
          <li>{t("Orari kontrollohet sërish nga paraqitjet në bazë dhe shfaqet konfirmimi “Nuk ekziston asnjë konflikt”.")}</li>
          <li>{t("Orari ruhet me statusin")} <strong>{t("draft")}</strong> {t("dhe mund të shkarkohet në PDF.")}</li>
        </ul>
      </section>

      <section id="publikimi">
        <h2>{t("4. Publikimi")}</h2>
        <p>
          {t("Pasi e kontrollon, administratori klikon")} <strong>{t("“Publiko orarin”")}</strong>{t(". Vetëm një orar mund të jetë i publikuar në të njëjtën kohë, dhe publikimi mund të tërhiqet nëse duhet korrigjuar diçka. Një orar me konflikte nuk mund të publikohet.")}
        </p>
      </section>

      <section id="studentet">
        <h2>{t("Për studentët dhe stafin")}</h2>
        <ol>
          <li>{t("Regjistrohuni te")} <Link to="/hyrja">{t("Qasja")}</Link> me email-in zyrtar të universitetit.</li>
          <li>{t("Nëse orari është publikuar, e shihni menjëherë dhe mund ta shkarkoni në PDF.")}</li>
          <li>
            {t("Studentët mund të shkruajnë ID-në nga SEMS (p.sh.")} <code>200719100024</code>{t(") për të parë vetëm")}{" "}
            <strong>{t("provimet e veta")}</strong>.
          </li>
          <li>{t("Nëse orari ende nuk është publikuar, shfaqet mesazhi “Orari përfundimtar i provimeve nuk është caktuar ende.”")}</li>
        </ol>
      </section>

      <section id="pyetje">
        <h2>{t("Pyetje të shpeshta")}</h2>
        <div className="accordion" id="faq">
          {[
            [
              t("A mund të kem dy provime në të njëjtën ditë?"),
              t("Zakonisht jo. Kur administrata aktivizon rregullin “Maksimum një provim në ditë për student”, që është i ndezur si parazgjedhje, çdo student ka më së shumti një provim në ditë. Pa këtë rregull, aplikacioni garanton vetëm që provimet të mos jenë në të njëjtin termin (datë dhe orë)."),
            ],
            [
              t("Pse orari ka pikërisht kaq termine?"),
              t("Algoritmi përpiqet të përdorë sa më pak termine. Numri varet nga konfliktet: nëse p.sh. pesë lëndë kanë të gjitha studentë të përbashkët me njëra-tjetrën, nevojiten të paktën pesë termine."),
            ],
            [
              t("Nuk e shoh lëndën time te “Provimet e mia”."),
              t("Kontrolloni që ID-ja e studentit të jetë e njëjtë si në SEMS dhe që lënda të jetë paraqitur në afatin aktual. Mund të shihni edhe orarin e plotë."),
            ],
            [
              t("Kush mund ta ndryshojë orarin?"),
              t("Vetëm administrata e fakultetit. Studentët dhe stafi kanë qasje vetëm për lexim."),
            ],
          ].map(([q, a], i) => (
            <details className="doc-faq" key={q} open={i === 0}>
              <summary>{q}</summary>
              <p className="mb-0">{a}</p>
            </details>
          ))}
        </div>

        <div className="doc-cta">
          <div>
            <strong>{t("Gati për ta parë orarin?")}</strong>
            <div className="small text-body-secondary">{t("Kyçuni me email-in zyrtar të universitetit.")}</div>
          </div>
          <Link to="/hyrja" className="btn btn-primary">
            <i className="bi bi-box-arrow-in-right me-2" />{t("Qasja")}
          </Link>
        </div>
      </section>
    </PublicPage>
  );
}
