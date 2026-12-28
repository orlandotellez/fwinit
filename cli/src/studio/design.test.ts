/** Design-system report and gallery access for the read-only studio. */
import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import {
  DesignGalleryError,
  buildDesignReport,
  listInstalledProjectSystems,
  readDesignGallery,
  readProjectDesignFile,
  readProjectDesignSystems,
} from "./design.js";

const repoRoot = resolve(import.meta.dir, "../../..");
const SYSTEMS = ["md3", "hig", "skillset", "skeleton", "pastel", "console", "fluent", "cajora"];
const GALLERY_FILES: Record<string, string> = {
  md3: "01-galeria-material-design-3.html",
  hig: "01-galeria-hig.html",
  skillset: "01-galeria-skillset.html",
  skeleton: "01-galeria-skeleton.html",
  pastel: "01-galeria-pastel.html",
  console: "01-galeria-console.html",
  fluent: "01-galeria-fluent.html",
  cajora: "01-galeria-cajora.html",
};

async function expectGalleryError(
  root: string,
  system: string,
  code: DesignGalleryError["code"]
): Promise<void> {
  try {
    await readDesignGallery(root, system);
    throw new Error("expected rejection");
  } catch (error) {
    expect(error).toBeInstanceOf(DesignGalleryError);
    expect((error as DesignGalleryError).code).toBe(code);
  }
}

describe("studio design systems", () => {
  test("report lists the eight systems with gallery metadata found in this repo", async () => {
    const report = await buildDesignReport(repoRoot);

    expect(report.available).toBe(true);
    expect(report.repoRoot).toBe(repoRoot);
    expect(report.systems).toHaveLength(SYSTEMS.length);
    expect(report.systems.map((system) => system.id)).toEqual(SYSTEMS);

    for (const system of report.systems) {
      expect(system.name).toBe(system.id.toUpperCase());
      expect(system.description.length).toBeGreaterThan(0);
      expect(system.title.length).toBeGreaterThan(0);
      expect(system.brief.length).toBeGreaterThan(0);
      expect(system.command).toBe(`fwinit design ${system.id} mi-proyecto`);
      expect(system.galleryAvailable).toBe(true);
      expect(system.galleryPath).toBe(
        `galleries/${system.id}-gallery/${GALLERY_FILES[system.id]}`
      );
      expect("apps" in system).toBe(false);
    }

    const md3 = report.systems[0];
    expect(md3?.title).toBe("Material Design 3 · Galería de componentes");
    expect(md3?.brief).toBe(
      "Página HTML y CSS autocontenida que muestra todos los componentes y tokens de Material Design 3, con tema claro y oscuro."
    );
    expect(md3?.description).toBe(
      "Dashboards estáticos de Material Design 3: 8 apps en HTML, CSS y JS, sin build"
    );
    expect(md3?.galleryPath).toBe(
      "galleries/md3-gallery/01-galeria-material-design-3.html"
    );

    const hig = report.systems[1];
    expect(hig?.title).toBe("Apple Human Interface Guidelines · Galería de componentes");
    expect(hig?.brief).toBe(hig?.description);
    expect(hig?.galleryPath).toBe("galleries/hig-gallery/01-galeria-hig.html");

    const cajora = report.systems.find((system) => system.id === "cajora");
    expect(cajora).toMatchObject({
      name: "CAJORA",
      title: "Cajora · Galería de componentes",
      brief:
        "Página HTML y CSS autocontenida que muestra los tokens y componentes del sistema Cajora, consola comercial oscura con siete temas de acento.",
      galleryAvailable: true,
      galleryPath: "galleries/cajora-gallery/01-galeria-cajora.html",
    });
  });

  test("report omits the project section when no projectRoot is given", async () => {
    const report = await buildDesignReport(repoRoot);
    expect(report.project).toEqual({ found: false, systems: [] });
  });

  test("unavailable report carries the reason and no systems", async () => {
    const report = await buildDesignReport(null, "sin repositorio");

    expect(report).toEqual({
      available: false,
      reason: "sin repositorio",
      repoRoot: null,
      systems: [],
      project: { found: false, systems: [] },
      generatedAt: report.generatedAt,
    });
    expect(Number.isNaN(Date.parse(report.generatedAt))).toBe(false);
  });

  test("readDesignGallery returns the gallery HTML for a registered system", async () => {
    const html = await readDesignGallery(repoRoot, "md3");

    expect(typeof html).toBe("string");
    expect(html).toContain("Material Design 3");
    expect(html).toContain("<!DOCTYPE html>");
  });

  test("readDesignGallery returns the Cajora gallery HTML", async () => {
    const html = await readDesignGallery(repoRoot, "cajora");

    expect(typeof html).toBe("string");
    expect(html).toContain("Cajora · Galería de componentes");
  });

  test("readDesignGallery rejects malformed, unknown and missing galleries with typed errors", async () => {
    await expectGalleryError(repoRoot, "../md3", "invalid");
    await expectGalleryError(repoRoot, "md3/../../etc", "invalid");
    await expectGalleryError(repoRoot, "nope", "missing");
    await expectGalleryError(resolve(repoRoot, "does-not-exist"), "md3", "missing");
  });
});

describe("studio project design systems", () => {
  test("discovers project systems, design.json title and tracked dashboards", async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const root = mkdtempSync(join(tmpdir(), "fwinit-studio-project-design-"));
    try {
      mkdirSync(join(root, "design", "design-system", "md3", "dashboard", "pos", "assets"), {
        recursive: true,
      });
      mkdirSync(join(root, "design", "design-system", "md3", "dashboard", "crm"), {
        recursive: true,
      });
      mkdirSync(join(root, "design", "design-system", "Foo"), { recursive: true });
      writeFileSync(
        join(root, "design", "design-system", "md3", "index.html"),
        "<title>HTML</title>"
      );
      writeFileSync(
        join(root, "design", "design-system", "md3", "design.json"),
        JSON.stringify({ title: "MD3 del proyecto" })
      );
      writeFileSync(
        join(root, "design", "design-system", "md3", "dashboard", "pos", "index.html"),
        "<html></html>"
      );
      writeFileSync(
        join(root, "design", "design-system", "md3", "dashboard", "pos", "assets", "app.js"),
        "console.log('pos');"
      );
      writeFileSync(
        join(root, "design", "design-system", "Foo", "index.html"),
        "<html></html>"
      );

      const project = await readProjectDesignSystems(root);

      expect(project.found).toBe(true);
      expect(project.systems).toEqual([
        {
          id: "md3",
          name: "MD3",
          title: "MD3 del proyecto",
          hasGallery: true,
          galleryPath: "design/design-system/md3/index.html",
          dashboards: [
            {
              slug: "pos",
              label: "Punto de venta",
              path: "design/design-system/md3/dashboard/pos/index.html",
              hasIndex: true,
            },
            {
              slug: "crm",
              label: "CRM",
              path: "design/design-system/md3/dashboard/crm/index.html",
              hasIndex: false,
            },
          ],
        },
      ]);

      const report = await buildDesignReport(repoRoot, undefined, root);
      expect(report.project.found).toBe(true);
      expect(report.project.systems[0]?.id).toBe("md3");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("falls back to the HTML title and then the template name", async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const root = mkdtempSync(join(tmpdir(), "fwinit-studio-project-design-title-"));
    try {
      mkdirSync(join(root, "design", "design-system", "hig"), { recursive: true });
      mkdirSync(join(root, "design", "design-system", "skeleton"), { recursive: true });
      writeFileSync(
        join(root, "design", "design-system", "hig", "index.html"),
        "<!doctype html><html><head><title>HIG hecho a mano</title></head></html>"
      );
      const project = await readProjectDesignSystems(root);
      expect(project.systems.map((system) => system.id)).toEqual(["hig", "skeleton"]);
      expect(project.systems[0]).toMatchObject({
        title: "HIG hecho a mano",
        hasGallery: true,
        dashboards: [],
      });
      expect(project.systems[1]).toMatchObject({
        title: "SKELETON",
        hasGallery: false,
        dashboards: [],
      });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("discovers custom project slugs with gallery, design.json and known dashboards", async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const root = mkdtempSync(join(tmpdir(), "fwinit-studio-project-design-custom-"));
    try {
      mkdirSync(join(root, "design", "design-system", "mi-cafe", "dashboard", "pos"), {
        recursive: true,
      });
      mkdirSync(join(root, "design", "design-system", "mi-cafe", "assets"), {
        recursive: true,
      });
      writeFileSync(
        join(root, "design", "design-system", "mi-cafe", "index.html"),
        "<!doctype html><html><head><title>Mi Café · Galería de componentes</title></head><body>galería</body></html>"
      );
      writeFileSync(
        join(root, "design", "design-system", "mi-cafe", "design.json"),
        JSON.stringify({ title: "Mi Café", brief: "Sistema de diseño propio de Mi Café" })
      );
      writeFileSync(
        join(root, "design", "design-system", "mi-cafe", "dashboard", "pos", "index.html"),
        "<html></html>"
      );
      writeFileSync(
        join(root, "design", "design-system", "mi-cafe", "assets", "app.js"),
        "console.log('cafe');"
      );

      const project = await readProjectDesignSystems(root);

      expect(project.found).toBe(true);
      expect(project.systems).toEqual([
        {
          id: "mi-cafe",
          name: "mi-cafe",
          title: "Mi Café",
          brief: "Sistema de diseño propio de Mi Café",
          hasGallery: true,
          galleryPath: "design/design-system/mi-cafe/index.html",
          dashboards: [
            {
              slug: "pos",
              label: "Punto de venta",
              path: "design/design-system/mi-cafe/dashboard/pos/index.html",
              hasIndex: true,
            },
          ],
        },
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("sorts registry systems first and custom slugs alphabetically, ignoring invalid or gallery-less folders", async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const root = mkdtempSync(join(tmpdir(), "fwinit-studio-project-design-order-"));
    try {
      mkdirSync(join(root, "design", "design-system", "md3"), { recursive: true });
      mkdirSync(join(root, "design", "design-system", "zeta"), { recursive: true });
      mkdirSync(join(root, "design", "design-system", "alfa"), { recursive: true });
      mkdirSync(join(root, "design", "design-system", "sin-titulo"), { recursive: true });
      mkdirSync(join(root, "design", "design-system", "sin-galeria"), { recursive: true });
      mkdirSync(join(root, "design", "design-system", "Mayus"), { recursive: true });
      writeFileSync(
        join(root, "design", "design-system", "zeta", "index.html"),
        "<title>Zeta</title>"
      );
      writeFileSync(
        join(root, "design", "design-system", "alfa", "index.html"),
        "<title>Alfa</title>"
      );
      writeFileSync(
        join(root, "design", "design-system", "sin-titulo", "index.html"),
        "<html></html>"
      );
      writeFileSync(
        join(root, "design", "design-system", "Mayus", "index.html"),
        "<title>Mayus</title>"
      );

      const project = await readProjectDesignSystems(root);

      expect(project.systems.map((system) => system.id)).toEqual([
        "md3",
        "alfa",
        "sin-titulo",
        "zeta",
      ]);
      const alfa = project.systems.find((system) => system.id === "alfa");
      expect(alfa).toMatchObject({
        name: "alfa",
        title: "Alfa",
        brief: "Alfa",
        hasGallery: true,
      });
      const sinTitulo = project.systems.find((system) => system.id === "sin-titulo");
      expect(sinTitulo).toMatchObject({
        name: "sin-titulo",
        title: "sin-titulo",
        brief: "sin-titulo",
        hasGallery: true,
      });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("reads a legacy root design-system for reports, installed systems and files", async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const root = mkdtempSync(join(tmpdir(), "fwinit-studio-project-design-legacy-"));
    try {
      mkdirSync(join(root, "design-system", "md3", "dashboard", "pos"), { recursive: true });
      writeFileSync(
        join(root, "design-system", "md3", "index.html"),
        "<!doctype html><html><head><title>MD3 legacy</title></head><body>legacy</body></html>"
      );
      writeFileSync(
        join(root, "design-system", "md3", "dashboard", "pos", "index.html"),
        "<html></html>"
      );

      const project = await readProjectDesignSystems(root);
      expect(project.found).toBe(true);
      expect(project.systems).toEqual([
        {
          id: "md3",
          name: "MD3",
          title: "MD3 legacy",
          hasGallery: true,
          galleryPath: "design-system/md3/index.html",
          dashboards: [
            {
              slug: "pos",
              label: "Punto de venta",
              path: "design-system/md3/dashboard/pos/index.html",
              hasIndex: true,
            },
          ],
        },
      ]);

      expect(await listInstalledProjectSystems(root)).toEqual(["md3"]);
      const file = await readProjectDesignFile(root, "md3", "index.html");
      expect(file.html).toBe(true);
      expect(Buffer.from(file.data).toString("utf8")).toContain("MD3 legacy");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("prefers design/design-system over the legacy root on collisions", async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const root = mkdtempSync(join(tmpdir(), "fwinit-studio-project-design-priority-"));
    try {
      mkdirSync(join(root, "design", "design-system", "md3"), { recursive: true });
      mkdirSync(join(root, "design-system", "md3"), { recursive: true });
      mkdirSync(join(root, "design-system", "hig"), { recursive: true });
      writeFileSync(
        join(root, "design", "design-system", "md3", "index.html"),
        "<!doctype html><html><head><title>MD3 nueva</title></head><body>nueva</body></html>"
      );
      writeFileSync(
        join(root, "design", "design-system", "md3", "design.json"),
        JSON.stringify({ title: "MD3 nueva" })
      );
      writeFileSync(
        join(root, "design-system", "md3", "index.html"),
        "<!doctype html><html><head><title>MD3 vieja</title></head><body>vieja</body></html>"
      );
      writeFileSync(
        join(root, "design-system", "md3", "design.json"),
        JSON.stringify({ title: "MD3 vieja" })
      );
      writeFileSync(
        join(root, "design-system", "hig", "index.html"),
        "<!doctype html><html><head><title>HIG legacy</title></head><body>hig</body></html>"
      );

      const project = await readProjectDesignSystems(root);
      expect(project.systems.map((system) => system.id)).toEqual(["md3", "hig"]);
      expect(project.systems[0]).toMatchObject({
        id: "md3",
        title: "MD3 nueva",
        galleryPath: "design/design-system/md3/index.html",
      });
      expect(project.systems[1]).toMatchObject({
        id: "hig",
        title: "HIG legacy",
        galleryPath: "design-system/hig/index.html",
      });

      expect(await listInstalledProjectSystems(root)).toEqual(["hig", "md3"]);
      const file = await readProjectDesignFile(root, "md3", "index.html");
      const html = Buffer.from(file.data).toString("utf8");
      expect(html).toContain("MD3 nueva");
      expect(html).not.toContain("MD3 vieja");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("rejects an escaping symlinked new-root system instead of falling back to legacy", async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const root = mkdtempSync(join(tmpdir(), "fwinit-studio-project-design-escape-"));
    try {
      const outside = join(root, "outside", "design", "design-system", "md3");
      mkdirSync(outside, { recursive: true });
      writeFileSync(join(outside, "index.html"), "<title>Outside</title>");
      mkdirSync(join(root, "design-system", "md3"), { recursive: true });
      writeFileSync(join(root, "design-system", "md3", "index.html"), "<title>Legacy</title>");
      mkdirSync(join(root, "design", "design-system"), { recursive: true });
      symlinkSync(outside, join(root, "design", "design-system", "md3"));

      const report = await readProjectDesignSystems(root);
      expect(report.systems).toEqual([]);
      expect(await listInstalledProjectSystems(root)).toEqual([]);
      await expect(readProjectDesignFile(root, "md3", "index.html")).rejects.toMatchObject({
        code: "outside",
      });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test("reports an absent design-system directory without failing", async () => {
    const { mkdtempSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const root = mkdtempSync(join(tmpdir(), "fwinit-studio-project-design-empty-"));
    try {
      expect(await readProjectDesignSystems(root)).toEqual({ found: false, systems: [] });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("studio design fallback", () => {
  test("resolves a galleries folder before the landing public fallback", async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } = await import(
      "node:fs"
    );
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const fakeRepo = mkdtempSync(join(tmpdir(), "fwinit-studio-design-galleries-"));
    try {
      symlinkSync(resolve(repoRoot, "templates"), join(fakeRepo, "templates"));
      mkdirSync(join(fakeRepo, "galleries", "md3-gallery"), { recursive: true });
      writeFileSync(
        join(fakeRepo, "galleries", "md3-gallery", "design.json"),
        JSON.stringify({
          title: "Material Design 3 local",
          brief: "Galería local de MD3",
          artboards: [{ file: "01-galeria-md3.html" }],
        })
      );
      writeFileSync(
        join(fakeRepo, "galleries", "md3-gallery", "01-galeria-md3.html"),
        "<!DOCTYPE html><html><head><title>Material Design 3 local</title></head></html>"
      );

      const report = await buildDesignReport(fakeRepo);
      const md3 = report.systems.find((system) => system.id === "md3");
      expect(md3).toMatchObject({
        title: "Material Design 3 local",
        brief: "Galería local de MD3",
        galleryAvailable: true,
        galleryPath: "galleries/md3-gallery/01-galeria-md3.html",
      });

      const html = await readDesignGallery(fakeRepo, "md3");
      expect(html).toContain("Material Design 3 local");
    } finally {
      rmSync(fakeRepo, { recursive: true, force: true });
    }
  });

  test("falls back to the landing public gallery when galleries is absent", async () => {
    const { mkdtempSync, mkdirSync, rmSync, symlinkSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const fakeRepo = mkdtempSync(join(tmpdir(), "fwinit-studio-design-"));
    try {
      symlinkSync(resolve(repoRoot, "templates"), join(fakeRepo, "templates"));
      mkdirSync(join(fakeRepo, "landing-page", "public", "sistemas"), {
        recursive: true,
      });
      symlinkSync(
        resolve(repoRoot, "landing-page", "public", "sistemas", "md3"),
        join(fakeRepo, "landing-page", "public", "sistemas", "md3")
      );

      const report = await buildDesignReport(fakeRepo);
      const md3 = report.systems.find((system) => system.id === "md3");
      expect(md3?.galleryAvailable).toBe(true);
      expect(md3?.galleryPath).toBe("landing-page/public/sistemas/md3/index.html");
      expect(md3?.title).toBe("Material Design 3 · Galería de componentes");
      expect(md3?.brief).toBe(md3?.description);

      const html = await readDesignGallery(fakeRepo, "md3");
      expect(html).toContain("Material Design 3 · Galería de componentes");
    } finally {
      rmSync(fakeRepo, { recursive: true, force: true });
    }
  });
});
