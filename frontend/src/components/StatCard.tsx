interface Props {
  icon: string;
  label: string;
  value: string | number;
  hint?: string;
}

export default function StatCard({ icon, label, value, hint }: Props) {
  return (
    <div className="card stat-card h-100">
      <div className="card-body d-flex align-items-center gap-3">
        <div className="stat-card__icon">
          <i className={`bi ${icon}`} />
        </div>
        <div className="min-w-0">
          <div className="stat-card__value">{value}</div>
          <div className="stat-card__label">{label}</div>
          {hint && <div className="small text-body-secondary">{hint}</div>}
        </div>
      </div>
    </div>
  );
}
