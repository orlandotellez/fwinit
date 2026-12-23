/*
 * Launcher shell: polls the native sidecar status and navigates the webview to
 * the fwinit Studio web UI once the sidecar announces its URL and token.
 */

import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

interface StudioInfo {
  url: string;
  token: string;
  ready: boolean;
  error: string | null;
}

const POLL_INTERVAL_MS = 300;
const SIDECAR_HINT =
  "Compilá el sidecar con `cd ../cli && bun run build:sidecar` o definí FWINIT_STUDIO_SIDECAR apuntando al binario fwinit-studio.";

type LaunchState = { kind: "waiting" } | { kind: "error"; message: string };

export default function App() {
  const [state, setState] = useState<LaunchState>({ kind: "waiting" });

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let navigated = false;

    const poll = async () => {
      try {
        const info = await invoke<StudioInfo>("studio_info");
        if (cancelled) return;

        if (info.error) {
          setState({ kind: "error", message: info.error });
          return;
        }

        if (info.ready && info.url) {
          if (navigated) return;
          navigated = true;
          const target = `${info.url.replace(/\/$/, "")}/?token=${encodeURIComponent(info.token)}`;
          window.location.replace(target);
          return;
        }
      } catch (error) {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : String(error);
        setState({
          kind: "error",
          message: `No se pudo consultar el estado del sidecar: ${message}`,
        });
        return;
      }

      timer = window.setTimeout(() => {
        void poll();
      }, POLL_INTERVAL_MS);
    };

    void poll();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  if (state.kind === "error") {
    return (
      <main className="launcher">
        <section className="panel panel-error" role="alert">
          <h1>fwinit Studio no pudo iniciar</h1>
          <p className="message">{state.message}</p>
          <p className="hint">{SIDECAR_HINT}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="launcher">
      <section className="panel" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <h1>Iniciando fwinit Studio…</h1>
      </section>
    </main>
  );
}
