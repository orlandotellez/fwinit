import { ThemeToggle } from "@/components/common/ThemeToggle";
import { NAV_ITEMS, type View } from "@/components/layout/Sidebar";

interface TopbarProps {
  title: string;
  subtitle?: string;
  view: View;
  onNavigate: (view: View) => void;
}

export function Topbar({ title, subtitle, view, onNavigate }: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar-main">
        <div className="topbar-heading">
          <h1 className="topbar-title">{title}</h1>
          {subtitle && <p className="topbar-subtitle">{subtitle}</p>}
        </div>
        <span className="env-badge">{import.meta.env.VITE_APP_ENV ?? "dev"}</span>
      </div>

      <nav className="mobile-nav" aria-label="Principal">
        <div className="mobile-nav-items">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`mobile-nav-item${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={24} strokeWidth={2} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        <ThemeToggle compact />
      </nav>
    </header>
  );
}
