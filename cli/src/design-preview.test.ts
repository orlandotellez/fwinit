/** Design previews: real gallery parsing, honest fallbacks and card rendering. */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EMBEDDED_DESIGN_PREVIEWS } from "./design-preview-data.js";
import {
  designPreviewDetailLines,
  formatDesignChoiceDescription,
  readDesignPreview,
  renderDesignPreviewCard,
} from "./design-preview.js";
import {
  getDesignSystemTemplates,
  findTemplate,
  type Template,
} from "./templates.js";

const REPO_ROOT = join(import.meta.dir, "..", "..");
const ANSI = /\u001b\[[0-9;]*m/;
const savedLevel = chalk.level;
const tempDirs: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "fwinit-preview-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  chalk.level = savedLevel;
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("readDesignPreview", () => {
  test("parses all eight real gallery sources including cajora", async () => {
    const systems = getDesignSystemTemplates();
    expect(systems.length).toBe(8);

    for (const template of systems) {
      const id = template.folder.toLowerCase();
      const preview = await readDesignPreview(REPO_ROOT, template);
      expect(preview.id, id).toBe(id);
      expect(preview.title.length, id).toBeGreaterThan(0);
      expect(preview.brief.length, id).toBeGreaterThan(0);
      expect(preview.apps.length, id).toBe(8);
      expect(preview.palette.length, id).toBeGreaterThan(0);
      expect(preview.fontFamily, id).toBeTruthy();
      for (const token of preview.palette) {
        expect(token.hex, `${id} ${token.token}`).toMatch(/^#[0-9A-F]{6}$/);
        expect(token.token, id).toStartWith("--");
      }
    }
  });

  test("reads the md3 palette, font, title, brief and apps from real files", async () => {
    const preview = await readDesignPreview(REPO_ROOT, findTemplate("md3")!);
    expect(preview.title).toBe("Material Design 3 · Galería de componentes");
    expect(preview.brief).toContain("Material Design 3");
    expect(preview.fontFamily).toContain("system-ui");
    const tokens = new Map(preview.palette.map((entry) => [entry.token, entry.hex]));
    expect(tokens.get("--primary")).toBe("#6750A4");
    expect(tokens.get("--secondary")).toBe("#625B71");
    expect(tokens.get("--error")).toBe("#B3261E");
    expect(preview.apps.map((app) => app.slug)).toContain("pos");
    expect(preview.apps.find((app) => app.slug === "pos")?.purpose).toContain("venta");
  });

  test("cajora resolves the repo-root gallery and its design.json context", async () => {
    const preview = await readDesignPreview(REPO_ROOT, findTemplate("cajora")!);
    expect(preview.title).toBe("Cajora · Galería de componentes");
    expect(preview.brief).toContain("consola comercial oscura");
    const tokens = new Map(preview.palette.map((entry) => [entry.token, entry.hex]));
    expect(tokens.get("--accent")).toBe("#2F9E63");
    expect(preview.apps.length).toBe(8);
  });

  test("fills embedded palette when a live registered gallery lacks tokens", async () => {
    const repo = tempDir();
    const dir = join(repo, "material-web", "design", "md3-gallery");
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "01-galeria-md3.html"),
      `<html><head><title>Fixture sin tokens</title><style>:root { --not-a-color: none; font-family: "Test Sans", sans-serif; }</style></head><body></body></html>`
    );

    const preview = await readDesignPreview(repo, findTemplate("md3")!);
    expect(preview.title).toBe("Fixture sin tokens");
    expect(preview.palette.length).toBeGreaterThanOrEqual(4);
    expect(preview.palette[0]).toEqual({
      token: "--primary",
      hex: "#6750A4",
    });
    expect(preview.fontFamily).toContain("Test Sans");
    expect(preview.apps.length).toBe(8);
    expect(preview.source).toContain("01-galeria-md3.html");

    const card = renderDesignPreviewCard(preview, { columns: 80, color: false });
    expect(card).not.toContain("sin tokens legibles");
  });

  test("uses embedded palette, font, title and brief for all eight systems without a repo", async () => {
    const systems = getDesignSystemTemplates();
    expect(systems.length).toBe(8);

    for (const template of systems) {
      const id = template.folder.toLowerCase();
      for (const root of [undefined, "/tmp/empty-nonexistent"]) {
        const preview = await readDesignPreview(root, template);
        expect(preview.id, id).toBe(id);
        expect(preview.title.trim().length, id).toBeGreaterThan(0);
        expect(preview.brief.trim().length, id).toBeGreaterThan(0);
        expect(preview.apps.length, id).toBe(8);
        expect(preview.fontFamily, id).toBeTruthy();
        expect(preview.fontFamily!.trim().length, id).toBeGreaterThan(0);
        expect(preview.palette.length, id).toBeGreaterThanOrEqual(4);
        for (const entry of preview.palette) {
          expect(entry.token, `${id} ${entry.token}`).toMatch(/^--[\w-]+$/);
          expect(entry.hex, `${id} ${entry.token}`).toMatch(/^#[0-9a-fA-F]{6}$/);
        }

        const card = renderDesignPreviewCard(preview, {
          columns: 100,
          color: false,
        });
        expect(card, id).toContain("███");
        expect(card, id).toContain(preview.palette[0].hex);
        expect(card, id).toContain(preview.palette[0].token);
        expect(card, id).toContain("Aa Bb Cc 0123");
        expect(card, id).not.toContain("sin tokens legibles");
        expect(card, id).not.toContain("sin tipografía legible");

        const detail = designPreviewDetailLines(preview, {
          color: false,
        }).join("\n");
        expect(detail, id).toContain("Paleta:");
        expect(detail, id).toContain("Tipografía:");
        expect(detail, id).not.toContain("sin tokens legibles");
        expect(detail, id).not.toContain("sin tipografía legible");

        const description = formatDesignChoiceDescription(
          preview,
          template.description,
          { color: false }
        );
        expect(description, id).toContain("███");
      }
    }
  });

  test("embedded tokens and hex values exist in the real landing gallery files", () => {
    const systems = getDesignSystemTemplates();
    for (const template of systems) {
      const id = template.folder.toLowerCase();
      const embedded = EMBEDDED_DESIGN_PREVIEWS[id];
      expect(embedded, id).toBeDefined();
      const html = readFileSync(
        join(
          REPO_ROOT,
          "landing-page",
          "public",
          "sistemas",
          id,
          "index.html"
        ),
        "utf-8"
      );
      expect(html, id).toContain(embedded.title);
      for (const entry of embedded.palette) {
        expect(html, `${id} ${entry.token}`).toContain(entry.token);
        expect(html, `${id} ${entry.token} ${entry.hex}`).toContain(entry.hex);
      }
    }
  });

  test("falls back honestly for a system with neither live nor embedded data", async () => {
    const repo = tempDir();
    const dir = join(repo, "material-web", "design", "ghost-gallery");
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "01-galeria-ghost.html"),
      `<html><head><title>Fixture sin tokens</title><style>:root { --not-a-color: none; font-family: "Test Sans", sans-serif; }</style></head><body></body></html>`
    );
    const ghost: Template = {
      name: "Ghost",
      alias: ["ghost"],
      description: "Sistema fantasma",
      folder: "GHOST",
      runtime: "node",
      layer: "frontend",
    };

    const preview = await readDesignPreview(repo, ghost);
    expect(preview.title).toBe("Fixture sin tokens");
    expect(preview.palette).toEqual([]);
    expect(preview.fontFamily).toContain("Test Sans");
    expect(preview.apps.length).toBe(8);

    const card = renderDesignPreviewCard(preview, { columns: 80, color: false });
    expect(card).toContain("sin tokens legibles");

    const empty = await readDesignPreview(undefined, ghost);
    expect(empty.palette).toEqual([]);
    expect(empty.fontFamily).toBeNull();
    const emptyCard = renderDesignPreviewCard(empty, {
      columns: 80,
      color: false,
    });
    expect(emptyCard).toContain("sin tokens legibles");
    expect(emptyCard).toContain("sin tipografía legible");
  });
});

describe("renderDesignPreviewCard", () => {
  test("renders title, brief, palette, font and app chips without ANSI under NO_COLOR", async () => {
    chalk.level = 0;
    const preview = await readDesignPreview(REPO_ROOT, findTemplate("md3")!);
    const card = renderDesignPreviewCard(preview, { columns: 80, color: false });
    expect(card).not.toMatch(ANSI);
    expect(card).toContain("Material Design 3");
    expect(card).toContain("--primary");
    expect(card).toContain("#6750A4");
    expect(card).toContain("Aa Bb Cc 0123");
    expect(card).toContain("Punto de venta");
    expect(card).toContain("Barbería");
    for (const line of card.split("\n")) {
      expect([...line].length).toBeLessThanOrEqual(80);
    }
    expect(renderDesignPreviewCard(preview, { columns: 80, color: false })).toBe(
      card
    );
  });

  test("paints the palette blocks when color is enabled", async () => {
    chalk.level = 3;
    const preview = await readDesignPreview(REPO_ROOT, findTemplate("md3")!);
    const card = renderDesignPreviewCard(preview, { columns: 80, color: true });
    expect(card).toMatch(ANSI);
    expect(card).toContain("███");
  });
});
