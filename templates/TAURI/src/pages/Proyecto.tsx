// Project page: template tree, startup steps and API configuration note.
import { projectStartSteps, tauriProjectTree } from "@/data/project-tree";

export function Proyecto() {
  return (
    <div className="proyecto">
      <header className="page-intro">
        <p className="section-label">Template Tauri</p>
        <h2 className="page-title">Tu proyecto, ya armado</h2>
        <p className="page-lede">
          Este template viene con React 19, Vite 7, Tauri 2 y TypeScript, con el
          mismo diseño fwinit que React Native y Flutter. Este es su árbol real:
        </p>
      </header>

      <div className="project-layout">
        <section className="card tree-card" aria-labelledby="project-tree-title">
          <div className="tree-head">
            <p id="project-tree-title" className="section-label">
              Árbol del proyecto
            </p>
            <span className="badge badge-neutral">tauri-app/</span>
          </div>
          <pre className="code-block tree-code" tabIndex={0}>
            <code>{tauriProjectTree}</code>
          </pre>
        </section>

        <div className="project-side">
          <section className="card steps-card" aria-labelledby="project-steps-title">
            <div className="steps-head">
              <p className="section-label">Arrancar</p>
              <h2 id="project-steps-title" className="card-title">
                Cuatro pasos y corre
              </h2>
            </div>
            <ol className="steps-list">
              {projectStartSteps.map((step, index) => (
                <li key={step.title} className="step-row">
                  <span className="step-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div className="step-body">
                    <h3 className="step-title">{step.title}</h3>
                    <p className="step-detail">{step.detail}</p>
                    <pre className="code-block step-command">
                      <code>{step.command}</code>
                    </pre>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="card note-card" aria-labelledby="project-config-title">
            <h2 id="project-config-title" className="card-title">
              Configuración del API
            </h2>
            <p className="card-text">
              Copiá <code className="code">config-api.json.example</code> o{" "}
              <code className="code">.env.example</code> para definir la URL base.
              En desarrollo se usa <code className="code">VITE_API_URL</code>; en
              producción la URL se guarda en{" "}
              <code className="code">localStorage</code> y se pide la primera vez.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
