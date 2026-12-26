import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { FwinitLogo } from "@/components/common/FwinitLogo";
import { Spinner } from "@/components/common/Spinner";
import {
  DEFAULT_API_URL,
  fetchBootstrap,
  isValidApiUrl,
  readApiUrl,
  writeApiUrl,
} from "@/lib/api-config";

type State =
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "manual"; inputValue: string; error: string | null }
  | { kind: "retrieving"; prevInputValue: string; prevError: string | null };

export function SplashScreen() {
  return (
    <div className="splash" role="status" aria-live="polite">
      <div className="splash-brand">
        <FwinitLogo fontSize={12} />
      </div>
      <Spinner size="lg" label="Cargando configuración" />
      <p className="splash-label">Cargando configuración</p>
    </div>
  );
}

function ManualConfigForm({
  initialValue,
  initialError,
  onSubmit,
  onRetry,
  retrying,
}: {
  initialValue: string;
  initialError: string | null;
  onSubmit: (url: string) => void;
  onRetry: () => void;
  retrying: boolean;
}) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(initialError);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!isValidApiUrl(trimmed)) {
      setError(
        "URL inválida. Debe empezar con http:// o https:// y terminar con un host válido.",
      );
      return;
    }
    onSubmit(trimmed);
  };

  const errorId = "api-url-error";
  const showError = error !== null;

  return (
    <div className="manual-screen">
      <form onSubmit={handleSubmit} className="manual-card">
        <div className="manual-logo">
          <FwinitLogo fontSize={12} />
        </div>
        <h2 className="manual-title">Configurar servidor del API</h2>
        <p className="manual-text">
          No tenemos una URL guardada del API. Ingresá la URL del backend de tu
          dashboard para continuar.
        </p>
        <div className={`field${showError ? " has-error" : ""}`}>
          <label htmlFor="api-url" className="field-label">
            URL del API
          </label>
          <input
            id="api-url"
            name="api-url"
            className={`input${showError ? " is-error" : ""}`}
            type="text"
            inputMode="url"
            autoComplete="url"
            autoFocus
            required
            aria-invalid={showError}
            aria-describedby={showError ? errorId : undefined}
            placeholder="http://localhost:3000/api/v1"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
          />
          {showError && (
            <p id={errorId} role="alert" className="field-error">
              {error}
            </p>
          )}
        </div>
        <button type="submit" className="btn btn-primary" disabled={retrying} aria-busy={retrying}>
          Guardar y continuar
        </button>
        <button
          type="button"
          className="btn btn-outline"
          onClick={onRetry}
          disabled={retrying}
          aria-busy={retrying}
        >
          {retrying ? (
            <>
              <Spinner label="Reintentando" />
              <span>Reintentando</span>
            </>
          ) : (
            "Reintentar"
          )}
        </button>
      </form>
    </div>
  );
}

export function AppBootstrap({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const result = await fetchBootstrap();
      if (cancelled) return;

      if (result !== null) {
        writeApiUrl(result.apiUrl);
        setState({ kind: "ready" });
        return;
      }

      if (readApiUrl() !== DEFAULT_API_URL) {
        setState({ kind: "ready" });
        return;
      }

      setState({ kind: "manual", inputValue: "", error: null });
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.kind === "ready") {
    return children;
  }
  if (state.kind === "loading") return <SplashScreen />;

  if (state.kind === "retrieving") {
    return (
      <ManualConfigForm
        initialValue={state.prevInputValue}
        initialError={state.prevError ?? "Reintentando resolución de configuración…"}
        retrying
        onSubmit={(url) => {
          writeApiUrl(url);
          setState({ kind: "ready" });
        }}
        onRetry={() => {}}
      />
    );
  }

  return (
    <ManualConfigForm
      initialValue={state.inputValue}
      initialError={state.error}
      retrying={false}
      onSubmit={(url) => {
        writeApiUrl(url);
        setState({ kind: "ready" });
      }}
      onRetry={() =>
        setState((prev) =>
          prev.kind === "manual"
            ? { kind: "retrieving", prevInputValue: prev.inputValue, prevError: prev.error }
            : prev,
        )
      }
    />
  );
}
