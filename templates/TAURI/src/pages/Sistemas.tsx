// Design systems page: catalog of bundled systems with their CLI commands.
import { designSystems } from "@/data/design-systems";

export function Sistemas() {
  return (
    <div className="sistemas">
      <header className="page-intro">
        <p className="section-label">Diseño</p>
        <h2 className="page-title">{designSystems.length} sistemas de diseño</h2>
        <p className="page-lede">
          Cada sistema llega con las 8 apps de gestión y su template.json.{" "}
          <code className="code">fwinit design</code> los copia completos en la
          raíz de tu proyecto.
        </p>
      </header>

      <ul className="system-grid">
        {designSystems.map((system) => (
          <li key={system.id} className="card system-card">
            <div className="system-head">
              <span
                className="system-swatch"
                style={{ backgroundColor: system.accent }}
                role="img"
                aria-label={`Acento ${system.name}`}
              >
                {system.id.slice(0, 2).toUpperCase()}
              </span>
              <div className="system-title-wrap">
                <h3 className="system-name">{system.name}</h3>
                <span className="system-id">/{system.id}</span>
              </div>
            </div>
            <p className="system-description">{system.description}</p>
            <pre className="code-block system-command">
              <code>{system.command}</code>
            </pre>
          </li>
        ))}
      </ul>

      <section className="card system-footer" aria-labelledby="systems-footer-title">
        <h2 id="systems-footer-title" className="card-title">
          Sistema completo en una línea
        </h2>
        <pre className="code-block system-footer-command">
          <code>fwinit design md3 mi-proyecto</code>
        </pre>
      </section>
    </div>
  );
}
