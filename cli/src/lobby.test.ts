/** Unit tests for the CLI project lobby model and card renderer. */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { visibleLength } from "./menu.js";
import { registerProject } from "./studio/projects.js";
import {
  LOBBY_CARD_GAP,
  LOBBY_CARD_MIN_WIDTH,
  filterLobbyProjects,
  lobbyGridGeometry,
  loadLobbyProjects,
  moveLobbySelection,
  renderLobby,
  renderLobbyPlain,
  shouldStartInLobby,
  shouldUseInteractiveLobby,
  summarizeProject,
  type LobbyProject,
} from "./lobby.js";

const ANSI = /\u001b\[[0-9:;]*m/g;
const strip = (text: string): string => text.replace(ANSI, "");
const savedLevel = chalk.level;
const tempDirs: string[] = [];

afterEach(() => {
  chalk.level = savedLevel;
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "fwinit-lobby-test-"));
  tempDirs.push(dir);
  return dir;
}

function project(
  overrides: Partial<LobbyProject> & { name: string }
): LobbyProject {
  const { name, ...rest } = overrides;
  return {
    id: `${name}-id`,
    name,
    path: `/tmp/${name}`,
    shortPath: `~/work/${name}`,
    fwinit: true,
    specs: 0,
    designs: 0,
    system: null,
    lastOpenedAt: "2024-05-01T10:00:00.000Z",
    current: false,
    ...rest,
  };
}

const NOW = Date.parse("2024-06-01T12:00:00.000Z");

function render(
  projects: readonly LobbyProject[],
  options: Partial<Parameters<typeof renderLobby>[1]> & {
    selectedIndex?: number;
    filter?: string;
    filterActive?: boolean;
  } = {}
): string[] {
  const { selectedIndex = 0, filter = "", filterActive, ...renderOptions } = options;
  return renderLobby(
    { projects, selectedIndex, filter, filterActive },
    { columns: 120, color: false, now: NOW, ...renderOptions }
  );
}

describe("summarizeProject counters", () => {
  test("counts specs, designs and the installed design system from a project tree", () => {
    const root = tempDir();
    const projectRoot = join(root, "mi-app");
    mkdirSync(join(projectRoot, "specs", "sub"), { recursive: true });
    writeFileSync(join(projectRoot, "specs", "a.md"), "a");
    writeFileSync(join(projectRoot, "specs", "sub", "b.md"), "b");
    mkdirSync(join(projectRoot, "design", "landing"), { recursive: true });
    writeFileSync(join(projectRoot, "design", "landing", "design.json"), "{}");
    mkdirSync(join(projectRoot, "design", "borrador"), { recursive: true });
    mkdirSync(join(projectRoot, "design", "design-system", "md3"), { recursive: true });
    writeFileSync(
      join(projectRoot, "design", "design-system", "md3", "index.html"),
      "<html>"
    );

    const summary = summarizeProject({
      id: "mi-app-1",
      name: "mi-app",
      path: projectRoot,
      lastOpenedAt: "2024-05-01T10:00:00.000Z",
      fwinit: false,
    });

    expect(summary.specs).toBe(2);
    expect(summary.designs).toBe(1);
    expect(summary.system).toBe("md3");
    expect(summary.fwinit).toBe(true);
  });

  test("detects an installed system from the legacy root design-system", () => {
    const root = tempDir();
    const projectRoot = join(root, "mi-app");
    mkdirSync(join(projectRoot, "design-system", "md3"), { recursive: true });
    writeFileSync(join(projectRoot, "design-system", "md3", "index.html"), "<html>");

    const summary = summarizeProject({
      id: "mi-app-1",
      name: "mi-app",
      path: projectRoot,
      lastOpenedAt: "2024-05-01T10:00:00.000Z",
      fwinit: false,
    });

    expect(summary.system).toBe("md3");
  });

  test("does not report a legacy system when the new-root folder escapes", () => {
    const root = tempDir();
    const projectRoot = join(root, "mi-app");
    mkdirSync(join(projectRoot, "design", "design-system"), { recursive: true });
    mkdirSync(join(projectRoot, "design-system", "md3"), { recursive: true });
    writeFileSync(join(projectRoot, "design-system", "md3", "index.html"), "<html>");
    symlinkSync(root, join(projectRoot, "design", "design-system", "md3"));

    const summary = summarizeProject({
      id: "mi-app-1",
      name: "mi-app",
      path: projectRoot,
      lastOpenedAt: "2024-05-01T10:00:00.000Z",
      fwinit: false,
    });

    expect(summary.system).toBeNull();
  });

  test("does not report legacy when the new-root system folder has no index.html", () => {
    const root = tempDir();
    const projectRoot = join(root, "mi-app");
    mkdirSync(join(projectRoot, "design", "design-system", "md3"), { recursive: true });
    mkdirSync(join(projectRoot, "design-system", "md3"), { recursive: true });
    writeFileSync(join(projectRoot, "design-system", "md3", "index.html"), "<html>");

    const summary = summarizeProject({
      id: "mi-app-1",
      name: "mi-app",
      path: projectRoot,
      lastOpenedAt: "2024-05-01T10:00:00.000Z",
      fwinit: false,
    });

    expect(summary.system).toBeNull();
  });

  test("is tolerant to missing directories", () => {
    const root = tempDir();
    const missing = join(root, "no-existe");
    const summary = summarizeProject({
      id: "x",
      name: "fantasma",
      path: missing,
      lastOpenedAt: "2024-05-01T10:00:00.000Z",
      fwinit: true,
    });
    expect(summary.specs).toBe(0);
    expect(summary.designs).toBe(0);
    expect(summary.system).toBeNull();
    expect(summary.fwinit).toBe(false);
  });
});

describe("lobby ordering and filtering", () => {
  test("places the current project first, then by lastOpenedAt desc and name", async () => {
    const workspace = tempDir();
    const configPath = join(workspace, "projects.json");
    const roots = ["alpha", "beta", "gamma"].map((name) => {
      const dir = join(workspace, name);
      mkdirSync(join(dir, "specs"), { recursive: true });
      return dir;
    });
    await registerProject(roots[0], configPath);
    await registerProject(roots[1], configPath);
    await registerProject(roots[2], configPath);
    const raw = await Bun.file(configPath).json();
    raw.projects[0].lastOpenedAt = "2024-01-01T00:00:00.000Z";
    raw.projects[1].lastOpenedAt = "2024-03-01T00:00:00.000Z";
    raw.projects[2].lastOpenedAt = "2024-02-01T00:00:00.000Z";
    await Bun.write(configPath, JSON.stringify(raw));

    const ordered = await loadLobbyProjects({ cwd: workspace, configPath });
    expect(ordered.map((entry) => entry.name)).toEqual(["beta", "gamma", "alpha"]);
    expect(ordered.every((entry) => entry.current === false)).toBe(true);

    const inside = await loadLobbyProjects({ cwd: join(roots[0], "specs"), configPath });
    expect(inside[0].name).toBe("alpha");
    expect(inside[0].current).toBe(true);
    expect(inside.slice(1).map((entry) => entry.name)).toEqual(["beta", "gamma"]);
  });

  test("filters by name or path case-insensitively", () => {
    const projects = [
      project({ name: "mi-api", path: "/work/mi-api", shortPath: "~/work/mi-api" }),
      project({ name: "Panel", path: "/work/panel-md3", shortPath: "~/work/panel-md3" }),
    ];
    expect(filterLobbyProjects(projects, "API").map((p) => p.name)).toEqual(["mi-api"]);
    expect(filterLobbyProjects(projects, "panel").map((p) => p.name)).toEqual(["Panel"]);
    expect(filterLobbyProjects(projects, "   ").length).toBe(2);
    expect(filterLobbyProjects(projects, "zzz").length).toBe(0);
  });
});

describe("lobby grid geometry", () => {
  test("uses 3 columns at 120, 2 at 80 and 1 when narrow", () => {
    expect(lobbyGridGeometry(120, 3).columns).toBe(3);
    expect(lobbyGridGeometry(80, 3).columns).toBe(2);
    expect(lobbyGridGeometry(60, 3).columns).toBe(1);
    for (const columns of [120, 80, 60]) {
      const geometry = lobbyGridGeometry(columns, 3);
      expect(geometry.gap).toBe(LOBBY_CARD_GAP);
      expect(geometry.cardWidth).toBeGreaterThanOrEqual(LOBBY_CARD_MIN_WIDTH);
      expect(
        geometry.columns * geometry.cardWidth + geometry.gap * (geometry.columns - 1)
      ).toBeLessThanOrEqual(columns);
    }
  });
});

describe("lobby navigation", () => {
  test("moves with left/right and up/down clamped to the grid", () => {
    expect(moveLobbySelection(0, 5, 2, "right")).toBe(1);
    expect(moveLobbySelection(0, 5, 2, "left")).toBe(0);
    expect(moveLobbySelection(0, 5, 2, "down")).toBe(2);
    expect(moveLobbySelection(4, 5, 2, "down")).toBe(4);
    expect(moveLobbySelection(4, 5, 2, "up")).toBe(2);
    expect(moveLobbySelection(1, 5, 2, "up")).toBe(1);
    expect(moveLobbySelection(0, 0, 2, "down")).toBe(0);
  });
});

describe("renderLobby cards", () => {
  const projects = [
    project({ name: "mi-api", current: true, specs: 3, designs: 0 }),
    project({ name: "panel-md3", specs: 1, designs: 2, system: "md3" }),
    project({ name: "viejo", specs: 0, designs: 0, fwinit: false }),
  ];

  test("renders a 3-column card grid at 120 columns with header, hints and selection", () => {
    const lines = render(projects, { columns: 120, selectedIndex: 1 });
    const plain = lines.map(strip);
    expect(plain[0]).toContain("FWINIT / lobby");
    expect(plain[0]).toContain("3 proyectos");
    const cardRow = plain.find((line) => line.includes("┌"));
    expect(cardRow).toBeDefined();
    expect((cardRow!.match(/┌/g) ?? []).length).toBe(3);
    for (const line of lines) {
      expect(visibleLength(line)).toBeLessThanOrEqual(120);
    }
    const text = plain.join("\n");
    expect(text).toContain("┌");
    expect(text).toContain("┐");
    expect(text).toContain("└");
    expect(text).toContain("┘");
    expect(text).toContain("│");
    expect(text).toContain("mi-api (actual)");
    expect(text).toContain("fwinit");
    expect(text).toContain("sin fwinit");
    expect(text).toContain("~/work/mi-api");
    expect(text).toContain("specs 1 · designs 2 · md3");
    expect(text).toContain("specs 3 · designs 0 · —");
    expect(text).toContain("2024-05-01");
    expect(text).toContain("▸ panel-md3");
    expect(text).toContain(
      "↑↓←→ mover · Enter entrar · c crear · a agregar · x quitar · / filtrar · q salir"
    );
  });

  test("renders 2 columns at 80 and 1 column when narrow", () => {
    const wide = render(projects, { columns: 80 });
    const firstRow = wide.map(strip).find((line) => line.includes("┌"));
    expect((firstRow!.match(/┌/g) ?? []).length).toBe(2);
    for (const line of wide) {
      expect(visibleLength(line)).toBeLessThanOrEqual(80);
    }

    const narrow = render(projects, { columns: 60 });
    const narrowRow = narrow.map(strip).find((line) => line.includes("┌"));
    expect((narrowRow!.match(/┌/g) ?? []).length).toBe(1);
    for (const line of narrow) {
      expect(visibleLength(line)).toBeLessThanOrEqual(60);
    }
    expect(narrow.map(strip).join("\n")).toContain("mi-api (actual)");
  });

  test("shows the empty state when there are no projects", () => {
    const text = render([], { columns: 80 }).map(strip).join("\n");
    expect(text).toContain("FWINIT / lobby");
    expect(text).toContain("Todavía no hay proyectos fwinit registrados");
    expect(text).toContain("c crear · a agregar");
  });

  test("shows the filter query and how to clear it", () => {
    const text = render(projects, { columns: 120, filter: "panel" })
      .map(strip)
      .join("\n");
    expect(text).toContain("panel-md3");
    expect(text).not.toContain("mi-api");
    expect(text).toContain('Filtro: "panel"');
    expect(text).toContain("Esc para limpiar");

    const noMatch = render(projects, { columns: 120, filter: "zzz" })
      .map(strip)
      .join("\n");
    expect(noMatch).toContain('Sin resultados para "zzz"');
  });

  test("paints the selected card with the brand accent only when color is on", () => {
    chalk.level = 3;
    const plainLines = render(projects, { columns: 120, selectedIndex: 0, color: false });
    expect(plainLines.join("\n")).not.toMatch(ANSI);

    const colored = render(projects, { columns: 120, selectedIndex: 0, color: true });
    expect(colored.join("\n")).toMatch(ANSI);
    expect(strip(colored.join("\n"))).toBe(strip(plainLines.join("\n")));
  });

  test("shows inline messages and the add path prompt", () => {
    const messageText = render(projects, {
      columns: 120,
      message: "La ruta no existe",
    })
      .map(strip)
      .join("\n");
    expect(messageText).toContain("La ruta no existe");

    const inputText = render(projects, {
      columns: 120,
      input: { mode: "add", text: "~/work/nuevo" },
    })
      .map(strip)
      .join("\n");
    expect(inputText).toContain("Ruta del proyecto: ~/work/nuevo");

    const confirmText = render(projects, {
      columns: 120,
      input: { mode: "remove", text: "", target: "mi-api" },
    })
      .map(strip)
      .join("\n");
    expect(confirmText).toContain("¿Quitar «mi-api» del lobby? (y/N)");
  });
});

describe("renderLobbyPlain", () => {
  test("renders one flat line per project without ANSI", () => {
    chalk.level = 3;
    const lines = renderLobbyPlain([
      project({ name: "mi-api", path: "/work/mi-api", shortPath: "~/work/mi-api", specs: 3, designs: 1, system: "md3" }),
      project({ name: "viejo", path: "/work/viejo", shortPath: "~/work/viejo" }),
    ]);
    expect(lines).toEqual([
      "mi-api  ~/work/mi-api  specs=3 designs=1 system=md3",
      "viejo  ~/work/viejo  specs=0 designs=0 system=-",
    ]);
    expect(lines.join("\n")).not.toMatch(ANSI);
    expect(renderLobbyPlain([])).toEqual(["Todavía no hay proyectos fwinit registrados"]);
  });
});

const CLI_ENTRY = join(import.meta.dir, "index.ts");

function runCli(args: string[], cwd: string, env: Record<string, string> = {}) {
  return spawnSync(process.execPath, [CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NO_COLOR: "1", ...env },
  });
}

describe("lobby CLI entry", () => {
  test("fwinit lobby --plain prints the flat project list without ANSI", async () => {
    const workspace = tempDir();
    const projectRoot = join(workspace, "mi-api");
    mkdirSync(join(projectRoot, "specs"), { recursive: true });
    const configPath = join(workspace, "projects.json");
    await registerProject(projectRoot, configPath);
    const cwd = join(workspace, "vacio");
    mkdirSync(cwd, { recursive: true });

    const result = runCli(["lobby", "--plain"], cwd, {
      FWINIT_PROJECTS_FILE: configPath,
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("mi-api");
    expect(result.stdout).toContain("specs=0 designs=0 system=-");
    expect(result.stdout).not.toContain("\u001b[");
  });

  test("fwinit without args prints the plain lobby outside a fwinit project", async () => {
    const workspace = tempDir();
    const cwd = join(workspace, "vacio");
    mkdirSync(cwd, { recursive: true });
    const configPath = join(workspace, "projects.json");
    const result = runCli([], cwd, { FWINIT_PROJECTS_FILE: configPath });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("Todavía no hay proyectos fwinit registrados");
    expect(result.stdout).not.toContain("\u001b[?1049h");
  });

  test("fwinit without args inside a fwinit project keeps the help output", () => {
    const workspace = tempDir();
    const cwd = join(workspace, "proyecto");
    mkdirSync(join(cwd, "specs"), { recursive: true });
    const result = runCli([], cwd, {
      FWINIT_PROJECTS_FILE: join(workspace, "projects.json"),
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Usage: fwinit");
  });

  test("root help lists the lobby command", () => {
    const cwd = tempDir();
    const result = runCli(["--help"], cwd);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("lobby");
  });
});

describe("lobby entry decisions", () => {
  test("starts in the lobby only when the cwd is not a fwinit project", () => {
    const root = tempDir();
    const empty = join(root, "vacio");
    mkdirSync(empty, { recursive: true });
    expect(shouldStartInLobby(empty)).toBe(true);

    const fwinit = join(root, "proyecto");
    mkdirSync(join(fwinit, "specs"), { recursive: true });
    expect(shouldStartInLobby(fwinit)).toBe(false);
  });

  test("uses the interactive lobby only with a TTY and color", () => {
    expect(shouldUseInteractiveLobby({ isTTY: true, color: true })).toBe(true);
    expect(shouldUseInteractiveLobby({ isTTY: true, color: false })).toBe(false);
    expect(shouldUseInteractiveLobby({ isTTY: false, color: true })).toBe(false);
  });
});
