import { Link } from "react-router-dom";
import BrandMark from "./BrandMark";
import { t } from "../i18n";

export default function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="text-white">
              <BrandMark variant="glass" subtitle={t("Orari i provimeve pa konflikte")} />
            </div>
            <p className="mt-3 mb-0 small" style={{ maxWidth: 360 }}>
              {t("Aplikacion në ueb për caktimin automatik të orarit të provimeve me anë të ngjyrosjes së grafit.")}
            </p>
          </div>
          <div className="col-6 col-lg-3">
            <h6>{t("Aplikacioni")}</h6>
            <ul className="list-unstyled small d-grid gap-2 mb-0">
              <li><Link to="/si-funksionon">{t("Si funksionon")}</Link></li>
              <li><Link to="/algoritmi">{t("Algoritmi DSatur")}</Link></li>
              <li><Link to="/hyrja">{t("Qasja")}</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-4">
            <h6>{t("Kontakti")}</h6>
            <ul className="list-unstyled small d-grid gap-2 mb-0">
              <li><i className="bi bi-geo-alt me-2" />{t("Fakulteti i Inxhinierisë Elektrike dhe Kompjuterike, Prishtinë")}</li>
              <li><i className="bi bi-mortarboard me-2" />{t("Universiteti i Prishtinës \"Hasan Prishtina\"")}</li>
            </ul>
          </div>
        </div>
        <div className="public-footer__bottom d-flex flex-wrap justify-content-between gap-2">
          <span>© {new Date().getFullYear()} {t("· Orari i Provimeve")}</span>
          <span>{t("Versioni 1.0.0")}</span>
        </div>
      </div>
    </footer>
  );
}
