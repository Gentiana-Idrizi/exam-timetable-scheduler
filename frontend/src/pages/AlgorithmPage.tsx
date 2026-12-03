import { Link } from "react-router-dom";
import PublicPage from "../components/PublicPage";
import { slotColor } from "../utils/slots";
import { lang, t } from "../i18n";

const TOC = [
  { id: "problemi", label: t("Problemi") },
  { id: "ngjyrosja", label: t("Ngjyrosja e grafit") },
  { id: "greedy", label: t("Algoritmi Greedy") },
  { id: "dsatur", label: t("Algoritmi DSatur") },
  { id: "shembull", label: t("Shembull hap pas hapi") },
  { id: "pseudokodi", label: t("Pseudokodi") },
  { id: "krahasimi", label: t("DSatur kundrejt Greedy") },
  { id: "referencat", label: t("Referencat") },
];

const NODES = [
  { id: "A", x: 150, y: 110, slot: 0 },
  { id: "B", x: 50, y: 40, slot: 1 },
  { id: "C", x: 50, y: 180, slot: 2 },
  { id: "D", x: 270, y: 110, slot: 1 },
];
const EDGES = [["A", "B"], ["A", "C"], ["A", "D"], ["B", "C"]];

const STEPS = [
  { step: 1, node: "A", sat: 0, deg: 3, used: "–", slot: 0, why: "Askush nuk ka termin; A ka më shumë konflikte (3)." },
  { step: 2, node: "B", sat: 1, deg: 1, used: "T1", slot: 1, why: "B, C, D kanë saturim 1; B dhe C kanë nga 1 fqinj pa termin, D asnjë. Barazimi B–C zgjidhet alfabetikisht." },
  { step: 3, node: "C", sat: 2, deg: 0, used: t("T1, T2"), slot: 2, why: "C ka saturimin më të madh (2): fqinjët A dhe B janë në T1 dhe T2." },
  { step: 4, node: "D", sat: 1, deg: 0, used: "T1", slot: 1, why: "Mbetet vetëm D; T2 është i lirë sepse D nuk lidhet me B." },
];

function ExampleGraph() {
  const pos = Object.fromEntries(NODES.map((n) => [n.id, n]));
  return (
    <svg viewBox="0 0 320 220" className="doc-figure" role="img" aria-label={t("Grafi i shembullit me katër lëndë")}>
      {EDGES.map(([a, b]) => (
        <line key={a + b} x1={pos[a].x} y1={pos[a].y} x2={pos[b].x} y2={pos[b].y} stroke="#b7bdc8" strokeWidth="2.5" />
      ))}
      {NODES.map((n) => (
        <g key={n.id}>
          <circle cx={n.x} cy={n.y} r="24" fill={slotColor(n.slot)} stroke="#fff" strokeWidth="3" />
          <text x={n.x} y={n.y + 1} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontWeight="700" fontSize="15">
            {n.id}
          </text>
          <text x={n.x} y={n.y + 40} textAnchor="middle" fontSize="12" fill="#4b5563" fontWeight="600">
            {t("T")}{n.slot + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function AlgorithmPage() {
  return (
    <PublicPage
      eyebrow={t("Algoritmi DSatur")}
      title={lang === "en" ? <>The <em>DSatur</em> algorithm and graph colouring</> : <>Algoritmi <em>DSatur</em> dhe ngjyrosja e grafit</>}
      lead={t("Si shndërrohet orari i provimeve në problem të ngjyrosjes së grafit, si e zgjidh DSatur hap pas hapi dhe pse zakonisht përdor më pak termine se Greedy.")}
      toc={TOC}
    >
      <section id="problemi">
        <h2>{t("Problemi")}</h2>
        <p>
          {t("Kemi një listë lëndësh dhe, për secilën, studentët që e kanë paraqitur provimin. Duhet t'i caktojmë çdo lënde një")}
          <strong> {t("termin")}</strong> {t("(datë dhe orë) në mënyrë që:")}
        </p>
        <ol>
          <li><strong>{t("Kufizim i fortë:")}</strong> {t("asnjë student të mos ketë dy provime në të njëjtin termin.")}</li>
          <li><strong>{t("Qëllimi:")}</strong> {t("afati të përfundojë me numrin më të vogël të mundshëm të termineve.")}</li>
        </ol>
      </section>

      <section id="ngjyrosja">
        <h2>{t("Ngjyrosja e grafit")}</h2>
        <p>
          {t("Ndërtojmë")} <strong>{t("grafin e konflikteve")}</strong> {t("G = (V, E): çdo lëndë është një nyje në V, dhe dy lëndë lidhen me brinjë në E nëse kanë të paktën një student të përbashkët. Një")} <em>{t("ngjyrosje e rregullt")}</em> {t("u jep nyjeve ngjyra ashtu që dy nyje fqinje të mos kenë kurrë të njëjtën ngjyrë.")}
        </p>
        <div className="doc-callout">
          <i className="bi bi-lightbulb" />
          <div>
            <strong>{t("Ngjyra = termin.")}</strong> {t("Një ngjyrosje e rregullt është një orar pa konflikte, dhe numri i ngjyrave është numri i termineve. Numri më i vogël i mundshëm quhet")} <em>{t("numri kromatik")}</em> {t("χ(G).")}
          </div>
        </div>
        <p>
          {t("Gjetja e χ(G) është problem")} <strong>{t("NP i vështirë")}</strong>{t(": për qindra lëndë nuk mund të provohen të gjitha kombinimet. Prandaj përdoren algoritme heuristike, që japin zgjidhje shumë të mira në kohë të shkurtër. Kufiri i poshtëm i dobishëm është klika më e madhe: nëse")} <em>{t("k")}</em> {t("lëndë janë të gjitha në konflikt me njëra-tjetrën, nevojiten të paktën")} <em>{t("k")}</em> {t("termine.")}
        </p>
      </section>

      <section id="greedy">
        <h2>{t("Algoritmi Greedy")}</h2>
        <p>
          {t("Greedy merr lëndët")} <strong>{t("sipas një renditjeje fikse")}</strong> {t("(p.sh. siç vijnë në të dhëna) dhe secilës i jep terminin më të vogël që nuk e përdor asnjë fqinj i saj. Është shumë i shpejtë, por rezultati varet fort nga renditja: e njëjta listë, e renditur ndryshe, mund të kërkojë shumë më tepër termine.")}
        </p>
        <p>
          {t("Varianti")} <strong>{t("Welsh–Powell")}</strong> {t("i rendit lëndët fillimisht sipas numrit të konflikteve (shkallës), nga më e madhja te më e vogla, dhe zakonisht jep rezultat më të mirë se renditja e rastit.")}
        </p>
      </section>

      <section id="dsatur">
        <h2>{t("Algoritmi DSatur")}</h2>
        <p>
          {t("DSatur (")}<em>{t("Degree of Saturation")}</em>{t("), i propozuar nga Daniel Brélaz në vitin 1979, nuk e fikson renditjen që në fillim. Në çdo hap zgjedh lëndën që është")} <strong>{t("më e kufizuar në atë moment")}</strong>.
        </p>
        <dl className="doc-defs">
          <dt>{t("Saturimi i një nyjeje")}</dt>
          <dd>{t("Numri i ngjyrave (termineve)")} <strong>{t("të ndryshme")}</strong> {t("që kanë marrë tashmë fqinjët e saj.")}</dd>
          <dt>{t("Shkalla")}</dt>
          <dd>{t("Numri i fqinjëve që ende nuk kanë termin.")}</dd>
        </dl>
        <ol>
          <li>{t("Zgjidh lëndën pa termin me")} <strong>{t("saturimin më të madh")}</strong>.</li>
          <li>{t("Nëse ka barazim, zgjidh atë me")} <strong>{t("shkallën më të madhe")}</strong>{t("; nëse sërish ka barazim, në këtë aplikacion zgjidhet sipas renditjes alfabetike, që rezultati të jetë i njëjtë çdo herë.")}</li>
          <li>{t("I cakto")} <strong>{t("terminin më të vogël të lirë")}</strong>{t(", që nuk e përdor asnjë fqinj.")}</li>
          <li>{t("Përditëso saturimin e fqinjëve dhe përsërit derisa të gjitha lëndët të kenë termin.")}</li>
        </ol>
        <p>
          {t("Intuita: lënda me saturim të lartë ka pak termine të lira; nëse lihet për më vonë, rrezikon të kërkojë një termin të ri. Duke e trajtuar e para, DSatur shmang termine të panevojshme. Për grafe bipartite (p.sh. ciklet me numër çift nyjesh) DSatur gjen gjithmonë zgjidhjen optimale me 2 ngjyra.")}
        </p>
      </section>

      <section id="shembull">
        <h2>{t("Shembull hap pas hapi")}</h2>
        <p>
          {t("Katër lëndë: A ka studentë të përbashkët me B, C dhe D; B dhe C kanë gjithashtu studentë të përbashkët. A, B dhe C formojnë një trekëndësh, pra nevojiten të paktën 3 termine.")}
        </p>
        <div className="row g-4 align-items-center">
          <div className="col-md-5">
            <ExampleGraph />
          </div>
          <div className="col-md-7">
            <div className="table-responsive">
              <table className="table table-sm align-middle small mb-0">
                <thead>
                  <tr>
                    <th>{t("Hapi")}</th>
                    <th>{t("Lënda")}</th>
                    <th>{t("Saturimi")}</th>
                    <th>{t("Fqinjë pa termin")}</th>
                    <th>{t("Të zëna")}</th>
                    <th>{t("Termini")}</th>
                  </tr>
                </thead>
                <tbody>
                  {STEPS.map((s) => (
                    <tr key={s.step}>
                      <td>{s.step}</td>
                      <td className="fw-bold">{s.node}</td>
                      <td>{s.sat}</td>
                      <td>{s.deg}</td>
                      <td>{s.used}</td>
                      <td><span className="slot-chip" style={{ background: slotColor(s.slot) }}>{t("T")}{s.slot + 1}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <ul className="mt-3">
          {STEPS.map((s) => (
            <li key={s.step}><strong>{t("Hapi")} {s.step}:</strong> {s.why}</li>
          ))}
        </ul>
        <p>
          {t("Rezultati:")} <strong>{t("3 termine")}</strong>{t(", aq sa kërkon trekëndëshi A–B–C, pra zgjidhja është optimale. Në aplikacion, i njëjti proces shfaqet si animim te paneli")} <em>{t("Vizualizimi DSatur")}</em>{t(", me shpjegimin e secilit vendim.")}
        </p>
      </section>

      <section id="pseudokodi">
        <h2>{t("Pseudokodi")}</h2>
        <pre className="doc-code">{`DSatur(G):
    për çdo nyje v:  ngjyrat_fqinje[v] ← ∅
    sa kohë ka nyje pa ngjyrë:
        v ← nyja pa ngjyrë me |ngjyrat_fqinje[v]| maksimale
            (barazim → më shumë fqinjë pa ngjyrë → alfabetikisht)
        c ← 0
        sa kohë c ∈ ngjyrat_fqinje[v]:  c ← c + 1
        ngjyra[v] ← c
        për çdo fqinj u i v pa ngjyrë:
            ngjyrat_fqinje[u] ← ngjyrat_fqinje[u] ∪ {c}
    kthe ngjyra`}</pre>
        <p>
          <strong>{t("Kompleksiteti:")}</strong> me kërkim linear të nyjes më të saturuar, koha është O(n²) për <em>{t("n")}</em> {t("lëndë, ndërsa Greedy është O(n + m) për")} <em>{t("m")}</em> {t("brinjë. Për qindra lëndë, të dy përfundojnë në milisekonda.")}
        </p>
      </section>

      <section id="krahasimi">
        <h2>{t("DSatur kundrejt Greedy")}</h2>
        <div className="table-responsive">
          <table className="table align-middle small">
            <thead>
              <tr>
                <th></th>
                <th>{t("Greedy")}</th>
                <th>{t("DSatur")}</th>
              </tr>
            </thead>
            <tbody>
              <tr><td className="fw-semibold">{t("Renditja e lëndëve")}</td><td>{t("Fikse, para fillimit")}</td><td>{t("Dinamike, në çdo hap")}</td></tr>
              <tr><td className="fw-semibold">{t("Numri i termineve")}</td><td>{t("Varet nga renditja")}</td><td>{t("Zakonisht më i vogël")}</td></tr>
              <tr><td className="fw-semibold">{t("Shpejtësia")}</td><td>{t("Më i shpejtë")}</td><td>{t("Pak më i ngadalshëm")}</td></tr>
              <tr><td className="fw-semibold">{t("Grafe bipartite")}</td><td>{t("Mund të përdorë shumë ngjyra")}</td><td>{t("Gjithmonë 2 ngjyra (optimal)")}</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          {t("Aplikacioni i krahason të dy algoritmet në skenarë me numër të ndryshëm lëndësh dhe studentësh, sipas numrit të termineve dhe kohës së ekzekutimit. Rezultatet shfaqen me tabela dhe grafikë te moduli")}{" "}
          <em>{t("Krahasimi i algoritmeve")}</em> {t("(vetëm për administratën).")}
        </p>
      </section>

      <section id="referencat">
        <h2>{t("Referencat")}</h2>
        <ol className="small">
          <li>{t("D. Brélaz, “New methods to color the vertices of a graph,”")} <em>{t("Communications of the ACM")}</em>{t(", vol. 22, no. 4, pp. 251–256, 1979.")}</li>
          <li>{t("D. J. A. Welsh, M. B. Powell, “An upper bound for the chromatic number of a graph and its application to timetabling problems,”")} <em>{t("The Computer Journal")}</em>{t(", vol. 10, no. 1, pp. 85–86, 1967.")}</li>
          <li>{t("R. M. R. Lewis,")} <em>{t("A Guide to Graph Colouring: Algorithms and Applications")}</em>{t(", 2nd ed., Springer, 2021.")}</li>
        </ol>
        <div className="doc-cta">
          <div>
            <strong>{t("Si përdoret kjo në praktikë?")}</strong>
            <div className="small text-body-secondary">{t("Shihni rrugën nga importi i paraqitjeve deri te publikimi.")}</div>
          </div>
          <Link to="/si-funksionon" className="btn btn-outline-primary">{t("Si funksionon")}</Link>
        </div>
      </section>
    </PublicPage>
  );
}
