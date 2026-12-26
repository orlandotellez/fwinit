import { useState, type FormEvent } from "react";
import { CheckCircle2, LoaderCircle, XCircle } from "lucide-react";
import { useSnackBar } from "@/components/common/SnackBar";
import { checkApiHealth, isValidApiUrl, readApiUrl, writeApiUrl } from "@/lib/api-config";

export function Settings() {
  const { show } = useSnackBar();
  const [value, setValue] = useState(readApiUrl());
  const [testing, setTesting] = useState<"idle" | "testing" | "ok" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!isValidApiUrl(trimmed)) {
      setError("URL inválida. Debe empezar con http:// o https://");
      return;
    }
    writeApiUrl(trimmed);
    setError(null);
    show("URL guardada", { tone: "success" });
  };

  const handleTest = async () => {
    const trimmed = value.trim();
    if (!isValidApiUrl(trimmed)) {
      setError("URL inválida. Corregí antes de probar.");
      return;
    }
    setTesting("testing");
    const ok = await checkApiHealth(trimmed);
    setTesting(ok ? "ok" : "error");
  };

  return (
    <div className="settings">
      <section className="card form-card" aria-labelledby="api-settings-title">
        <h2 id="api-settings-title" className="card-title">
          Servidor del API
        </h2>
        <p className="card-text">
          La URL se guarda en <code className="code">localStorage</code> y la resuelve{" "}
          <code className="code">api-config.ts</code> al arrancar (ver{" "}
          <code className="code">AppBootstrap</code>).
        </p>
        <form onSubmit={handleSubmit} className="form">
          <div className={`field${error ? " has-error" : ""}`}>
            <label htmlFor="api-url" className="field-label">
              URL del API
            </label>
            <input
              id="api-url"
              className={`input${error ? " is-error" : ""}`}
              type="text"
              inputMode="url"
              spellCheck={false}
              value={value}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "api-url-error" : undefined}
              onChange={(e) => {
                setValue(e.target.value);
                setTesting("idle");
                if (error) setError(null);
              }}
            />
            {error && (
              <p id="api-url-error" role="alert" className="field-error">
                {error}
              </p>
            )}
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              Guardar
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleTest}
              disabled={testing === "testing"}
              aria-busy={testing === "testing"}
            >
              {testing === "testing" ? (
                <>
                  <LoaderCircle size={20} strokeWidth={2} className="icon-spin" aria-hidden="true" />
                  <span>Probando</span>
                </>
              ) : (
                "Probar conexión"
              )}
            </button>
          </div>
          {testing === "ok" && (
            <p className="status-line status-success" role="status" aria-live="polite">
              <CheckCircle2 size={20} strokeWidth={2} aria-hidden="true" />
              <span>Conexión OK</span>
            </p>
          )}
          {testing === "error" && (
            <p className="status-line status-danger" role="status" aria-live="polite">
              <XCircle size={20} strokeWidth={2} aria-hidden="true" />
              <span>Sin respuesta del API</span>
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
