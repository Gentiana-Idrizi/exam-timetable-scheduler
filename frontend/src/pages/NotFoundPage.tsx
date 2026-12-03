import { Link } from "react-router-dom";
import { t } from "../i18n";

export default function NotFoundPage() {
  return (
    <div className="min-vh-100 d-grid place-items-center text-center p-4" style={{ placeItems: "center" }}>
      <div>
        <div className="eyebrow mb-2">{t("Gabim 404")}</div>
        <h1 className="display-5">{t("Faqja nuk u gjet")}</h1>
        <p className="text-body-secondary">{t("Adresa që kërkuat nuk ekziston.")}</p>
        <Link to="/" className="btn btn-primary mt-2">{t("Kthehu në ballinë")}</Link>
      </div>
    </div>
  );
}
