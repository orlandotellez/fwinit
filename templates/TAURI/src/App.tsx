import { useState } from "react";
import { Sidebar, type View } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { Dashboard } from "@/pages/Dashboard";
import { Proyecto } from "@/pages/Proyecto";
import { Settings } from "@/pages/Settings";
import { Sistemas } from "@/pages/Sistemas";

const VIEW_META: Record<View, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "Estado de tus proyectos fwinit" },
  project: { title: "Proyecto", subtitle: "Árbol del proyecto" },
  systems: { title: "Sistemas", subtitle: "Sistemas de diseño disponibles" },
  settings: { title: "Configuración", subtitle: "Conexión con el API del backend" },
};

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const meta = VIEW_META[view];

  return (
    <div className="layout">
      <Sidebar view={view} onNavigate={setView} />
      <div className="main">
        <Topbar title={meta.title} subtitle={meta.subtitle} view={view} onNavigate={setView} />
        <main className="content">
          {view === "dashboard" ? (
            <Dashboard />
          ) : view === "project" ? (
            <Proyecto />
          ) : view === "systems" ? (
            <Sistemas />
          ) : (
            <Settings />
          )}
        </main>
      </div>
    </div>
  );
}
