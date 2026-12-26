import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint: string;
  icon: ReactNode;
}

export function StatCard({ label, value, hint, icon }: StatCardProps) {
  return (
    <article className="card stat-card">
      <div className="stat-icon" aria-hidden="true">
        {icon}
      </div>
      <div className="stat-body">
        <p className="stat-label">{label}</p>
        <div className="stat-value">{value}</div>
        <p className="stat-hint">{hint}</p>
      </div>
    </article>
  );
}
