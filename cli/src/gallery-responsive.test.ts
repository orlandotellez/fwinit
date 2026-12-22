/** Gallery responsive shell contract: source markup and synced public copies. */
import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const REPO_ROOT = join(import.meta.dir, "..", "..");
const GALLERY_IDS = [
  "md3",
  "hig",
  "skillset",
  "skeleton",
  "pastel",
  "console",
  "fluent",
  "cajora",
] as const;

function gallerySource(id: string): { path: string; html: string } {
  const dir = join(REPO_ROOT, "galleries", `${id}-gallery`);
  const file = readdirSync(dir).find((name) =>
    /^01-galeria-.*\.html$/.test(name)
  );
  if (!file) {
    throw new Error(`missing 01-galeria-*.html in galleries/${id}-gallery`);
  }
  const path = join(dir, file);
  return { path, html: readFileSync(path, "utf-8") };
}

describe("gallery responsive contract", () => {
  for (const id of GALLERY_IDS) {
    test(`${id} declares the modal drawer, hamburger, FAB and scroll containment`, () => {
      const { html } = gallerySource(id);
      expect(html, `${id} showModal`).toContain("showModal");
      const buttons = html.match(/<button\b[^>]*>/g) ?? [];
      expect(
        buttons.some(
          (tag) =>
            tag.includes("aria-controls=") && tag.includes("aria-expanded=")
        ),
        `${id} hamburger`
      ).toBe(true);
      expect(html, `${id} FAB`).toContain('aria-label="Volver al inicio"');
      expect(html, `${id} safe area`).toContain("env(safe-area-inset-bottom");
      expect(html, `${id} overscroll`).toContain("overscroll-behavior");
      const closesOnEscape =
        /(?:dialog|drawer)\.addEventListener\(\s*['"]keydown['"][\s\S]{0,160}?['"]Escape['"]/.test(
          html
        ) ||
        /(?:dialog|drawer)\.addEventListener\(\s*['"]cancel['"]/.test(html);
      expect(closesOnEscape, `${id} escape handler`).toBe(true);
    });
  }

  test("landing public copies are byte-identical to gallery sources", () => {
    for (const id of GALLERY_IDS) {
      const { path: sourcePath } = gallerySource(id);
      const publicPath = join(
        REPO_ROOT,
        "landing-page",
        "public",
        "sistemas",
        id,
        "index.html"
      );
      expect(
        readFileSync(sourcePath).equals(readFileSync(publicPath)),
        `${id} public copy differs from ${sourcePath}`
      ).toBe(true);
    }
  });

  test("skillset wraps long code tokens inside .grule__list", () => {
    const { html } = gallerySource("skillset");
    expect(
      /\.grule__list[^}]*overflow-wrap\s*:\s*(anywhere|break-word)/.test(html) ||
        /\.grule__list\s+code\s*\{[^}]*overflow-wrap\s*:\s*(anywhere|break-word)/.test(html)
    ).toBe(true);
  });

  test("cajora .gtoc declares overscroll-behavior: contain", () => {
    const { html } = gallerySource("cajora");
    expect(/\.gtoc\s*\{[^}]*overscroll-behavior\s*:\s*contain/.test(html)).toBe(true);
  });
});
