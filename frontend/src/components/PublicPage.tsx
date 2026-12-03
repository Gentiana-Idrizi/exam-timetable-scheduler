import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import PublicFooter from "./PublicFooter";
import PublicNavbar from "./PublicNavbar";
import { t } from "../i18n";

export interface TocItem {
  id: string;
  label: string;
}

interface Props {
  eyebrow: string;
  title: ReactNode;
  lead: string;
  toc: TocItem[];
  children: ReactNode;
}

export default function PublicPage({ eyebrow, title, lead, toc, children }: Props) {
  return (
    <>
      <PublicNavbar />

      <header className="doc-hero">
        <div className="container">
          <nav aria-label="breadcrumb" className="small mb-3">
            <Link to="/" className="text-white-50">{t("Ballina")}</Link>
            <i className="bi bi-chevron-right mx-2 text-white-50" />
            <span className="text-white">{eyebrow}</span>
          </nav>
          <h1>{title}</h1>
          <p className="lead mb-0">{lead}</p>
        </div>
      </header>

      <div className="container py-5">
        <div className="row g-5">
          <aside className="col-lg-3 d-none d-lg-block">
            <nav className="doc-toc">
              <div className="eyebrow mb-3">{t("Përmbajtja")}</div>
              {toc.map((item) => (
                <a key={item.id} href={`#${item.id}`}>{item.label}</a>
              ))}
            </nav>
          </aside>
          <article className="col-lg-9 doc-body">{children}</article>
        </div>
      </div>

      <PublicFooter />
    </>
  );
}
