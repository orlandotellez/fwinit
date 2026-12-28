/**
 * Project lobby model and terminal card renderer: reads the shared projects
 * registry, summarises each project and lays out box-drawn cards in a grid.
 */
import chalk from "chalk";
import { existsSync, readdirSync, realpathSync, statSync, type Dirent } from "node:fs";
import { join, resolve, sep } from "node:path";
import {
  MENU_ACCENT,
  MENU_ERROR,
  shortenHomePath,
  wrapText,
} from "./menu.js";
import {
  detectFwinitProject,
  listProjects,
  type ProjectRecord,
} from "./studio/projects.js";

export const LOBBY_CARD_MIN_WIDTH = 34;
export const LOBBY_CARD_GAP = 2;
export const LOBBY_MAX_COLUMNS = 3;
export const LOBBY_KEYS_HINT =
  "↑↓←→ mover · Enter entrar · c crear · a agregar · x quitar · / filtrar · q salir";

const MAX_SPEC_DEPTH = 4;
const MAX_SPEC_ENTRIES = 2000;
const CARD_BODY_ROWS = 4;
const MINUTE = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

export interface LobbyProject {
  id: string;
  name: string;
  path: string;
  shortPath: string;
  fwinit: boolean;
  specs: number;
  designs: number;
  system: string | null;
  lastOpenedAt: string;
  current: boolean;
}

export interface LobbySummaryInput {
  id: string;
  name: string;
  path: string;
  lastOpenedAt: string;
  fwinit?: boolean;
}

export interface LobbyGridGeometry {
  columns: number;
  cardWidth: number;
  gap: number;
}

export interface LobbyModel {
  projects: readonly LobbyProject[];
  selectedIndex: number;
  filter?: string;
  filterActive?: boolean;
}

export interface LobbyInput {
  mode: "add" | "remove" | "filter";
  text: string;
  target?: string;
  targetId?: string;
}

export interface LobbyRenderOptions {
  columns: number;
  color: boolean;
  now?: number;
  message?: string;
  input?: LobbyInput;
  banner?: readonly string[];
}

export type LobbyNavKey = "left" | "right" | "up" | "down";

function accent(text: string, color: boolean): string {
  return color && chalk.level > 0 ? chalk.hex(MENU_ACCENT)(text) : text;
}

function bold(text: string, color: boolean): string {
  return color && chalk.level > 0 ? chalk.bold(text) : text;
}

function dim(text: string, color: boolean): string {
  return color && chalk.level > 0 ? chalk.dim(text) : text;
}

function error(text: string, color: boolean): string {
  return color && chalk.level > 0 ? chalk.hex(MENU_ERROR)(text) : text;
}

function truncatePlain(text: string, width: number): string {
  if (width <= 0) return "";
  const chars = [...text];
  if (chars.length <= width) return text;
  if (width === 1) return "…";
  return `${chars.slice(0, width - 1).join("")}…`;
}

function padPlain(text: string, width: number): string {
  const truncated = truncatePlain(text, width);
  const deficit = width - [...truncated].length;
  return deficit > 0 ? `${truncated}${" ".repeat(deficit)}` : truncated;
}

function countSpecsRecursive(root: string): number {
  let count = 0;
  let visited = 0;
  const walk = (dir: string, depth: number): void => {
    if (depth > MAX_SPEC_DEPTH || visited >= MAX_SPEC_ENTRIES) return;
    let entries: Dirent[];
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (visited >= MAX_SPEC_ENTRIES) return;
      visited += 1;
      if (entry.isDirectory()) {
        walk(join(dir, entry.name), depth + 1);
      } else {
        count += 1;
      }
    }
  };
  walk(root, 0);
  return count;
}

function subdirectoriesWithFile(root: string, marker: string): string[] {
  let entries: Dirent[];
  try {
    entries = readdirSync(root, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter(
      (entry) =>
        entry.isDirectory() && existsSync(join(root, entry.name, marker))
    )
    .map((entry) => entry.name)
    .sort();
}

function inspectSystemRoot(root: string): {
  dirs: Map<string, string>;
  blocked: Set<string>;
} {
  const dirs = new Map<string, string>();
  const blocked = new Set<string>();
  let realRoot: string;
  try {
    realRoot = realpathSync(root);
  } catch {
    return { dirs, blocked };
  }
  let entries: Dirent[];
  try {
    entries = readdirSync(root, { withFileTypes: true });
  } catch {
    return { dirs, blocked };
  }
  for (const entry of entries) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
    const dir = join(root, entry.name);
    try {
      if (!statSync(dir).isDirectory()) continue;
      const realDir = realpathSync(dir);
      if (realDir === realRoot || realDir.startsWith(`${realRoot}${sep}`)) {
        dirs.set(entry.name, dir);
      } else {
        blocked.add(entry.name);
      }
    } catch {
      blocked.add(entry.name);
    }
  }
  return { dirs, blocked };
}

function projectSystemDirs(projectPath: string): Map<string, string> {
  const resolved = new Map<string, string>();
  const blocked = new Set<string>();
  for (const root of [
    join(projectPath, "design", "design-system"),
    join(projectPath, "design-system"),
  ]) {
    const found = inspectSystemRoot(root);
    for (const name of found.blocked) blocked.add(name);
    for (const [name, dir] of found.dirs) {
      if (blocked.has(name) || resolved.has(name)) continue;
      resolved.set(name, dir);
    }
  }
  for (const name of blocked) resolved.delete(name);
  return resolved;
}

export function summarizeProject(
  record: LobbySummaryInput,
  options: { current?: boolean } = {}
): LobbyProject {
  const specs = countSpecsRecursive(join(record.path, "specs"));
  const designs = subdirectoriesWithFile(
    join(record.path, "design"),
    "design.json"
  ).length;
  const system =
    Array.from(projectSystemDirs(record.path).entries())
      .filter(([, dir]) => existsSync(join(dir, "index.html")))
      .map(([name]) => name)
      .sort()[0] ?? null;
  return {
    id: record.id,
    name: record.name,
    path: record.path,
    shortPath: shortenHomePath(record.path),
    fwinit: detectFwinitProject(record.path),
    specs,
    designs,
    system,
    lastOpenedAt: record.lastOpenedAt,
    current: options.current === true,
  };
}

function mostSpecificProject(
  cwd: string,
  records: readonly ProjectRecord[]
): string | undefined {
  let match: string | undefined;
  for (const record of records) {
    const path = record.path;
    const inside = cwd === path || cwd.startsWith(`${path}${sep}`);
    if (!inside) continue;
    if (match === undefined || path.length > match.length) match = path;
  }
  return match;
}

export function orderLobbyProjects(
  projects: readonly LobbyProject[]
): LobbyProject[] {
  return [...projects].sort((a, b) => {
    if (a.current !== b.current) return a.current ? -1 : 1;
    const byOpened = b.lastOpenedAt.localeCompare(a.lastOpenedAt);
    if (byOpened !== 0) return byOpened;
    return a.name.localeCompare(b.name);
  });
}

export function filterLobbyProjects(
  projects: readonly LobbyProject[],
  filter: string | undefined
): LobbyProject[] {
  const query = (filter ?? "").trim().toLowerCase();
  if (query === "") return [...projects];
  return projects.filter(
    (project) =>
      project.name.toLowerCase().includes(query) ||
      project.path.toLowerCase().includes(query) ||
      project.shortPath.toLowerCase().includes(query)
  );
}

export async function loadLobbyProjects(
  options: { cwd?: string; configPath?: string } = {}
): Promise<LobbyProject[]> {
  const cwd = resolve(options.cwd ?? process.cwd());
  let records: ProjectRecord[] = [];
  try {
    records = await listProjects(options.configPath);
  } catch {
    records = [];
  }
  const currentPath = mostSpecificProject(cwd, records);
  const projects = records.map((record) =>
    summarizeProject(record, { current: record.path === currentPath })
  );
  return orderLobbyProjects(projects);
}

export function lobbyGridGeometry(
  columns: number,
  count: number
): LobbyGridGeometry {
  const usable = Math.max(1, Math.trunc(columns));
  let capacity = 1;
  for (let candidate = LOBBY_MAX_COLUMNS; candidate >= 1; candidate -= 1) {
    const needed =
      candidate * LOBBY_CARD_MIN_WIDTH + (candidate - 1) * LOBBY_CARD_GAP;
    if (needed <= usable) {
      capacity = candidate;
      break;
    }
  }
  const gridColumns = Math.max(
    1,
    Math.min(capacity, Math.max(1, Math.trunc(count)))
  );
  const cardWidth = Math.max(
    2,
    Math.floor(
      (usable - LOBBY_CARD_GAP * (gridColumns - 1)) / gridColumns
    )
  );
  return { columns: gridColumns, cardWidth, gap: LOBBY_CARD_GAP };
}

export function moveLobbySelection(
  index: number,
  count: number,
  columns: number,
  key: LobbyNavKey
): number {
  if (count <= 0) return 0;
  const current = Math.min(Math.max(0, Math.trunc(index)), count - 1);
  const step = Math.max(1, Math.trunc(columns));
  switch (key) {
    case "left":
      return Math.max(0, current - 1);
    case "right":
      return Math.min(count - 1, current + 1);
    case "up":
      return current < step ? current : current - step;
    case "down":
      return current + step >= count ? current : current + step;
  }
}

function formatLastOpened(iso: string, now: number): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return "—";
  const diff = Math.max(0, now - parsed);
  if (diff < MINUTE) return "recién";
  if (diff < HOUR) return `hace ${Math.floor(diff / MINUTE)}m`;
  if (diff < DAY) return `hace ${Math.floor(diff / HOUR)}h`;
  if (diff < 7 * DAY) return `hace ${Math.floor(diff / DAY)}d`;
  return iso.slice(0, 10);
}

function cardLines(
  project: LobbyProject,
  geometry: LobbyGridGeometry,
  selected: boolean,
  color: boolean,
  now: number
): string[] {
  const width = geometry.cardWidth;
  const inner = Math.max(1, width - 2);
  const contentWidth = Math.max(1, inner - 2);
  const badge = project.fwinit ? "fwinit" : "sin fwinit";
  const badgeWidth = [...badge].length;
  const marker = selected ? "▸ " : "  ";
  const nameText = project.current
    ? `${project.name} (actual)`
    : project.name;
  const left = `${marker}${nameText}`;
  const titleLine =
    contentWidth > badgeWidth + 4
      ? `${padPlain(left, contentWidth - badgeWidth - 1)} ${badge}`
      : padPlain(left, contentWidth);
  const statsLine = `specs ${project.specs} · designs ${project.designs} · ${
    project.system ?? "—"
  }`;
  const openedLine = `abierto ${formatLastOpened(project.lastOpenedAt, now)}`;
  const body = [titleLine, project.shortPath, statsLine, openedLine].map(
    (text) => ` ${padPlain(text, contentWidth)} `
  );
  const top = `┌${"─".repeat(inner)}┐`;
  const bottom = `└${"─".repeat(inner)}┘`;
  if (!selected) {
    return [top, ...body.map((text) => `│${text}│`), bottom];
  }
  const edge = accent("│", color);
  return [
    accent(top, color),
    ...body.map((text, index) => {
      const styled = index === 0
        ? accent(bold(text, color), color)
        : accent(text, color);
      return `${edge}${styled}${edge}`;
    }),
    accent(bottom, color),
  ];
}

function cardRow(
  cards: readonly string[][],
  gap: number
): string[] {
  const rows: string[] = [];
  for (let line = 0; line <= CARD_BODY_ROWS + 1; line += 1) {
    const parts = cards
      .map((card) => card[line] ?? "")
      .filter((text) => text !== "");
    rows.push(parts.join(" ".repeat(gap)).trimEnd());
  }
  return rows;
}

export function renderLobby(
  model: LobbyModel,
  options: LobbyRenderOptions
): string[] {
  const columns = Math.max(1, Math.trunc(options.columns));
  const color = options.color;
  const now = options.now ?? Date.now();
  const filter = model.filter ?? "";
  const filterActive = model.filterActive === true;
  const visible = filterLobbyProjects(model.projects, filter);
  const count = visible.length;
  const selectedIndex =
    count === 0
      ? 0
      : Math.min(Math.max(0, Math.trunc(model.selectedIndex)), count - 1);
  const geometry = lobbyGridGeometry(columns, count);
  const countLabel = `${count} ${count === 1 ? "proyecto" : "proyectos"}`;

  const lines: string[] = [];
  if (options.banner !== undefined && options.banner.length > 0) {
    lines.push(...options.banner, "");
  }
  const headerPlain = `FWINIT / lobby · ${countLabel}`;
  lines.push(
    color
      ? `${accent("FWINIT / lobby", color)}${dim(` · ${countLabel}`, color)}`
      : headerPlain
  );

  const trimmedFilter = filter.trim();
  if (trimmedFilter !== "" || filterActive) {
    lines.push(
      dim(`Filtro: "${filter}" · Esc para limpiar`, color)
    );
  }

  lines.push("");

  if (count === 0) {
    const emptyText =
      model.projects.length === 0
        ? "Todavía no hay proyectos fwinit registrados"
        : `Sin resultados para "${filter}"`;
    lines.push(truncatePlain(emptyText, columns));
    lines.push("");
    lines.push(
      truncatePlain(
        model.projects.length === 0
          ? "c crear · a agregar"
          : "Esc para limpiar el filtro",
        columns
      )
    );
  } else {
    for (
      let start = 0;
      start < visible.length;
      start += geometry.columns
    ) {
      const chunk = visible.slice(start, start + geometry.columns);
      const cards = chunk.map((project, offset) =>
        cardLines(
          project,
          geometry,
          start + offset === selectedIndex,
          color,
          now
        )
      );
      lines.push(...cardRow(cards, geometry.gap));
    }
  }

  if (options.message !== undefined && options.message !== "") {
    lines.push("");
    for (const line of wrapText(options.message, columns)) {
      lines.push(error(line, color));
    }
  }

  if (options.input !== undefined) {
    lines.push("");
    const input = options.input;
    const promptText =
      input.mode === "add"
        ? `Ruta del proyecto: ${input.text}▏`
        : input.mode === "remove"
          ? `¿Quitar «${input.target ?? ""}» del lobby? (y/N)`
          : `Filtro: "${input.text}"▏`;
    for (const line of wrapText(promptText, columns)) {
      lines.push(bold(line, color));
    }
  }

  lines.push("");
  const hints =
    trimmedFilter !== "" || filterActive
      ? `${LOBBY_KEYS_HINT} · Esc limpia el filtro`
      : LOBBY_KEYS_HINT;
  for (const line of wrapText(hints, columns)) {
    lines.push(dim(line, color));
  }
  return lines;
}

export function renderLobbyPlain(
  projects: readonly LobbyProject[]
): string[] {
  if (projects.length === 0) {
    return ["Todavía no hay proyectos fwinit registrados"];
  }
  return projects.map(
    (project) =>
      `${project.name}  ${project.shortPath}  specs=${project.specs} designs=${project.designs} system=${project.system ?? "-"}`
  );
}

export function shouldStartInLobby(cwd: string): boolean {
  return !detectFwinitProject(cwd);
}

export function shouldUseInteractiveLobby(options: {
  isTTY: boolean;
  color: boolean;
}): boolean {
  return options.isTTY && options.color;
}
