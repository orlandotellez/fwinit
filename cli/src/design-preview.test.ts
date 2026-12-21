/** Design previews: real gallery parsing, honest fallbacks and card rendering. */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getDesignSystemTemplates, findTemplate } from "./templates.js";
import {
  readDesignPreview,
  renderDesignPreviewCard,
} from "./design-preview.js";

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

  test("falls back honestly when the gallery has no readable tokens", async () => {
    const repo = tempDir();
    const dir = join(repo, "material-web", "design", "md3-gallery");
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "01-galeria-md3.html"),
      `<html><head><title>Fixture sin tokens</title><style>:root { --not-a-color: none; font-family: "Test Sans", sans-serif; }</style></head><body></body></html>`
    );

    const preview = await readDesignPreview(repo, findTemplate("md3")!);
    expect(preview.title).toBe("Fixture sin tokens");
    expect(preview.palette).toEqual([]);
    expect(preview.fontFamily).toContain("Test Sans");
    expect(preview.apps.length).toBe(8);

    const card = renderDesignPreviewCard(preview, { columns: 80, color: false });
    expect(card).toContain("sin tokens legibles");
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
