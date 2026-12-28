/**
 * Integration of an existing project directory into fwinit: path expansion,
 * registry registration, Studio agent connection and the resulting summary.
 */
import { homedir } from "node:os";
import { resolve } from "node:path";
import { connectStudioAgents } from "./studio/connect.js";
import {
  registerProject,
  updateLastOpened,
  type ProjectRecord,
} from "./studio/projects.js";

export function expandHomePath(input: string): string {
  const trimmed = input.trim();
  if (trimmed === "~") return homedir();
  if (trimmed.startsWith("~/")) return resolve(homedir(), trimmed.slice(2));
  return resolve(trimmed);
}

export type AdoptConnectResult =
  | {
      status: "connected";
      files: string[];
      agentsFile: string;
      globalFile: string | null;
    }
  | { status: "failed"; error: string };

export interface AdoptProjectOutcome {
  record: ProjectRecord;
  connect: AdoptConnectResult;
}

export interface AdoptProjectOptions {
  configPath?: string;
  home?: string;
  gentleShellHome?: string;
  command?: string;
  cliEntry?: string;
}

export async function adoptExistingProject(
  rawPath: string,
  options: AdoptProjectOptions = {}
): Promise<AdoptProjectOutcome> {
  const record = await registerProject(
    expandHomePath(rawPath),
    options.configPath
  );
  await updateLastOpened(record.id, options.configPath);
  try {
    const connected = await connectStudioAgents({
      projectRoot: record.path,
      home: options.home,
      gentleShellHome: options.gentleShellHome,
      command: options.command,
      cliEntry: options.cliEntry,
    });
    return {
      record,
      connect: {
        status: "connected",
        files: connected.files,
        agentsFile: connected.agentsFile,
        globalFile: connected.globalFile,
      },
    };
  } catch (error) {
    return {
      record,
      connect: { status: "failed", error: (error as Error).message },
    };
  }
}

export function renderAdoptSummary(outcome: AdoptProjectOutcome): string[] {
  const { record, connect } = outcome;
  const lines: string[] = [`✔ Proyecto integrado: ${record.name}`];
  lines.push(`  Registro  ${record.path}`);
  lines.push(
    record.fwinit
      ? "  fwinit    detectado (specs/, design/, design/design-system/, .opencode o template.json)"
      : "  fwinit    sin marcadores (podés crear specs/ con la skill create-specs)"
  );
  if (connect.status === "connected") {
    for (const file of connect.files) lines.push(`  Config    ${file}`);
    if (connect.globalFile !== null) {
      lines.push(`  Global    ${connect.globalFile}`);
    }
    lines.push(`  Guía      ${connect.agentsFile}`);
    return lines;
  }
  lines.push(`  ✖ No se pudieron conectar los agentes: ${connect.error}`);
  lines.push(
    "    El proyecto quedó registrado; corregí el archivo y corré \"fwinit studio connect\"."
  );
  return lines;
}
