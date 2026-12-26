import { FolderTree, LayoutDashboard, LayoutGrid, Settings } from "lucide-react";
import { FwinitLogo } from "@/components/common/FwinitLogo";
import { ThemeToggle } from "@/components/common/ThemeToggle";

export type View = "dashboard" | "project" | "systems" | "settings";

export const NAV_ITEMS: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "project", label: "Proyecto", icon: FolderTree },
  { id: "systems", label: "Sistemas", icon: LayoutGrid },
  { id: "settings", label: "Configuración", icon: Settings },
];

interface SidebarProps {
  view: View;
  onNavigate: (view: View) => void;
}

export function Sidebar({ view, onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <FwinitLogo fontSize={8} />
      </div>

      <nav className="nav" aria-label="Principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item${active ? " active" : ""}`}
              aria-current={active ? "page" : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={24} strokeWidth={2} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-meta">
          <span className="version-badge">Tauri v2</span>
          <span className="version">scaffold de fwinit</span>
        </div>
        <ThemeToggle compact />
      </div>
    </aside>
  );
}
