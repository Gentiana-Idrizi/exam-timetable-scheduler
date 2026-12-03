import { Link } from "react-router-dom";
import { t } from "../i18n";

interface Props {
  to?: string;
  variant?: "solid" | "glass";
  subtitle?: string;
}

export default function BrandMark({ to = "/", variant = "solid", subtitle = t("Universiteti i Prishtinës") }: Props) {
  return (
    <Link to={to} className={`brand-mark ${variant === "glass" ? "brand-mark--glass" : ""}`}>
      <span className="brand-mark__tile">
        <i className="bi bi-calendar2-check" />
      </span>
      <span>
        <span className="brand-mark__name">{t("ORARI")}</span>
        <span className="brand-mark__sub">{subtitle}</span>
      </span>
    </Link>
  );
}
