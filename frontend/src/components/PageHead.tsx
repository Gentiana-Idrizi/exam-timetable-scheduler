import type { ReactNode } from "react";

interface Props {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export default function PageHead({ title, subtitle, actions }: Props) {
  return (
    <div className="page-head d-flex flex-wrap align-items-center gap-3">
      <div className="me-auto">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}
