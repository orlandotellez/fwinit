import { useEffect, useState } from "react";
import { Boxes, HeartPulse, Layers, Monitor } from "lucide-react";
import { Spinner } from "@/components/common/Spinner";
import { StatCard } from "@/components/common/StatCard";
import { backendCount, FWINIT_TEMPLATES, frontendCount } from "@/data/templates";
import { checkApiHealth, readApiUrl } from "@/lib/api-config";

type HealthState = "loading" | "ok" | "error";

export function Dashboard() {
  const [health, setHealth] = useState<HealthState>("loading");
  const apiUrl = readApiUrl();

  useEffect(() => {
    let cancelled = false;
    checkApiHealth(apiUrl).then((ok) => {
      if (!cancelled) setHealth(ok ? "ok" : "error");
    });
    return () => {
      cancelled = true;
    };
  }, [apiUrl]);

  const healthValue =
    health === "loading" ? (
      <span className="stat-loading">
        <Spinner label="Comprobando conexión" />
        <span>Comprobando</span>
      </span>
    ) : health === "ok" ? (
      <span className="badge badge-success">OK</span>
    ) : (
      <span className="badge badge-danger">Sin conexión</span>
    );

  return (
    <div className="dashboard">
      <div className="stats-grid">
        <StatCard
          label="Templates"
          value={String(FWINIT_TEMPLATES.length)}
          hint="disponibles en fwinit"
          icon={<Boxes size={24} strokeWidth={2} />}
        />
        <StatCard
          label="Backends"
          value={String(backendCount)}
          hint="API REST para conectar"
          icon={<Layers size={24} strokeWidth={2} />}
        />
        <StatCard
          label="Frontends"
          value={String(frontendCount)}
          hint="landing, desktop y móvil"
          icon={<Monitor size={24} strokeWidth={2} />}
        />
        <StatCard
          label="API health"
          value={healthValue}
          hint={
            health === "error"
              ? `${apiUrl} no responde`
              : health === "ok"
                ? "conectado al backend"
                : "verificando el backend"
          }
          icon={<HeartPulse size={24} strokeWidth={2} />}
        />
      </div>

      <section className="card table-card" aria-labelledby="templates-title">
        <div className="table-head">
          <h2 id="templates-title" className="card-title">
            Templates de fwinit
          </h2>
        </div>
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Template</th>
                <th>Capa</th>
                <th>Runtime</th>
                <th>Descripción</th>
              </tr>
            </thead>
            <tbody>
              {FWINIT_TEMPLATES.map((t) => (
                <tr key={t.name}>
                  <td className="tpl-name">{t.name}</td>
                  <td>
                    <span className={`badge badge-${t.layer}`}>{t.layer}</span>
                  </td>
                  <td>
                    <code className="code">{t.runtime}</code>
                  </td>
                  <td className="tpl-desc">{t.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
