/**
 * Entrypoint ejecutable del sidecar de escritorio: parsea los argumentos y
 * levanta el studio de fwinit en modo sidecar.
 */
import { parseSidecarArgs, runDesktopStudio } from "./sidecar.js";

const options = parseSidecarArgs(process.argv.slice(2));
runDesktopStudio(options).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`fwinit studio sidecar: ${message}\n`);
  process.exit(1);
});
