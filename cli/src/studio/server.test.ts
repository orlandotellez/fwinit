import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type {
  SkillFileContent,
  SkillFileList,
  SkillsReport,
  SpecFile,
  SpecsTree,
  StudioServer,
} from "./types.js";
import { startStudio } from "./server.js";


const cleaned: string[] = [];
let studio: StudioServer;
let projectRoot: string;
let emptyProject: string;
let emptyStudio: StudioServer;
let home: string;

async function makeDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  cleaned.push(dir);
  return dir;
}

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function seedProject(): Promise<string> {
  const root = await makeDir("fwinit-studio-project-");
  await mkdir(join(root, "specs", "docs"), { recursive: true });
  await mkdir(join(root, "specs", "modules", "backend"), { recursive: true });
  await writeFile(
    join(root, "specs", "docs", "01-descripcion.md"),
    "# Descripción del proyecto\n\nTexto normal.\n\n<script>alert(1)</script>\n\n[Ver stack](../modules/backend/01-stack.md)\n",
    "utf8"
  );
  await writeFile(
    join(root, "specs", "modules", "backend", "01-stack.md"),
    "# Stack\n\n| Campo | Valor |\n| --- | --- |\n| Lenguaje | TypeScript |\n",
    "utf8"
  );
  // Un archivo real con extensión no soportada para /api/specs/file, pero imagen válida para el asset.
  await writeFile(join(root, "specs", "docs", "diagrama.png"), PNG_BYTES);
  await writeFile(join(root, "specs", "docs", "grafico.jpg"), new Uint8Array([0xff, 0xd8, 0xff]));
  await writeFile(join(root, "specs", "docs", "plano.webp"), new Uint8Array([0x52, 0x49, 0x46, 0x46]));
  await writeFile(join(root, "specs", "docs", "logo.svg"), "<svg></svg>", "utf8");
  const outsideImage = await makeDir("fwinit-studio-outside-");
  await writeFile(join(outsideImage, "secret.png"), PNG_BYTES);
  await symlink(join(outsideImage, "secret.png"), join(root, "specs", "docs", "escape.png"));
  await mkdir(join(root, "design", "design-system", "md3", "dashboard", "pos", "assets"), {
    recursive: true,
  });
  await mkdir(join(root, "design", "design-system", "Foo"), { recursive: true });
  await writeFile(
    join(root, "design", "design-system", "md3", "index.html"),
    "<!doctype html><html><head><title>Galería del proyecto</title></head><body>galería</body></html>",
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "md3", "design.json"),
    JSON.stringify({ title: "MD3 del proyecto" }),
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "md3", "dashboard", "pos", "index.html"),
    "<!doctype html><html><head><title>POS</title></head><body>punto de venta</body></html>",
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "md3", "dashboard", "pos", "assets", "app.js"),
    "console.log('pos');",
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "md3", "dashboard", "pos", "ventas.html"),
    "<!doctype html><html><body>ventas</body></html>",
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "md3", "notes.md"),
    "# notas",
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "Foo", "index.html"),
    "<!doctype html><html><body>foo</body></html>",
    "utf8"
  );
  await mkdir(join(root, "design", "design-system", "mi-cafe", "dashboard", "pos"), {
    recursive: true,
  });
  await mkdir(join(root, "design", "design-system", "mi-cafe", "assets"), { recursive: true });
  await writeFile(
    join(root, "design", "design-system", "mi-cafe", "index.html"),
    "<!doctype html><html><head><title>Mi Café · Galería de componentes</title></head><body>galería mi café</body></html>",
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "mi-cafe", "design.json"),
    JSON.stringify({ title: "Mi Café", brief: "Sistema de diseño propio de Mi Café" }),
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "mi-cafe", "dashboard", "pos", "index.html"),
    "<!doctype html><html><head><title>POS</title></head><body>punto de venta mi café</body></html>",
    "utf8"
  );
  await writeFile(
    join(root, "design", "design-system", "mi-cafe", "assets", "app.js"),
    "console.log('cafe');",
    "utf8"
  );
  const outsideDesign = await makeDir("fwinit-studio-design-outside-");
  await writeFile(join(outsideDesign, "secret.txt"), "secreto del sistema", "utf8");
  await symlink(
    join(outsideDesign, "secret.txt"),
    join(root, "design", "design-system", "md3", "escape.txt")
  );
  await writeFile(
    join(root, "specs", "docs", "03-con-frontmatter.md"),
    "---\ntitle: Guía\nowner: equipo\n---\n\n# Guía\n\nCuerpo.\n",
    "utf8"
  );
  return root;
}

async function seedHome(): Promise<string> {
  const dir = await makeDir("fwinit-studio-home-");
  const skillDir = join(dir, ".config", "opencode", "skills", "create-specs");
  await mkdir(skillDir, { recursive: true });
  await writeFile(
    join(skillDir, "SKILL.md"),
    "---\nname: create-specs\ndescription: Genera la carpeta specs/ del proyecto\nmetadata:\n  author: Orlando\n  version: '1.0'\nlicense: MIT\n---\n\n# create-specs\n\nCuerpo de la skill.\n",
    "utf8"
  );
  await writeFile(join(skillDir, "command.md"), "# /create-specs\n\nPrompt del comando.\n", "utf8");
  // Extensión no soportada y un symlink que sale de la skill, para el 415 y el 403.
  await writeFile(join(skillDir, "diagrama.png"), "no es un png", "utf8");
  const secret = join(dir, "secreto.md");
  await writeFile(secret, "# Secreto\n\nNo se sirve.\n", "utf8");
  await symlink(secret, join(skillDir, "enlace.md"));
  return dir;
}

beforeAll(async () => {
  projectRoot = await seedProject();
  emptyProject = await makeDir("fwinit-studio-empty-");
  home = await seedHome();
  studio = await startStudio({
    port: 0,
    projectRoot,
    home,
    open: false,
    version: "9.9.9",
  });
  emptyStudio = await startStudio({
    port: 0,
    projectRoot: emptyProject,
    home,
    open: false,
    version: "9.9.9",
  });
});

afterAll(async () => {
  await studio?.close();
  await emptyStudio?.close();
  await Promise.all(cleaned.map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("studio server", () => {
  test("binds loopback on an ephemeral port", () => {
    expect(studio.address.host).toBe("127.0.0.1");
    expect(studio.address.port).toBeGreaterThan(0);
    expect(studio.address.url).toBe(`http://127.0.0.1:${studio.address.port}`);
  });

  test("serves the document with the MD3 rojo tokens and a strict CSP", async () => {
    const response = await fetch(`${studio.address.url}/`);
    const html = await response.text();
    const csp = response.headers.get("content-security-policy") ?? "";

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("img-src 'self' data:");
    expect(csp).not.toContain("fonts.googleapis.com");
    expect(csp).not.toContain("fonts.gstatic.com");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(html).toContain("fwinit");
    expect(html).toContain("v9.9.9");
    expect(html).toContain("Filtrar skills");
    expect(html).toContain("--primary: #A62B27");
    expect(html).toContain("--primary: #FFAFA5");
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).toContain("fwinit:theme");
    // `~` shortening in the client depends on this being in the inline meta.
    expect(html).toContain(`"home":"${home}"`);
  });

  test("reports installed skills with frontmatter metadata", async () => {
    const response = await fetch(`${studio.address.url}/api/skills`);
    const report = (await response.json()) as SkillsReport;

    expect(response.status).toBe(200);
    expect(report.targets).toHaveLength(3);
    expect(report.totals.global).toBe(1);
    expect(report.totals.project).toBe(0);

    const opencode = report.targets.find((target) => target.id === "opencode");
    expect(opencode?.globalExists).toBe(true);
    expect(opencode?.skills[0]).toMatchObject({
      name: "create-specs",
      description: "Genera la carpeta specs/ del proyecto",
      version: "1.0",
      license: "MIT",
      author: "Orlando",
      scope: "global",
      target: "opencode",
    });
    expect(opencode?.skills[0]?.path).toBe(join(home, ".config", "opencode", "skills", "create-specs", "SKILL.md"));
  });

  test("reports the specs tree of the project it was started in", async () => {
    const response = await fetch(`${studio.address.url}/api/specs`);
    const tree = (await response.json()) as SpecsTree;

    expect(response.status).toBe(200);
    expect(tree.found).toBe(true);
    expect(tree.projectRoot).toBe(projectRoot);
    expect(tree.sections).toEqual(["docs", "modules"]);
    expect(tree.totals.files).toBe(7);
  });

  test("renders a spec file and escapes source HTML", async () => {
    const response = await fetch(
      `${studio.address.url}/api/specs/file?path=${encodeURIComponent("docs/01-descripcion.md")}`
    );
    const file = (await response.json()) as SpecFile;

    expect(response.status).toBe(200);
    expect(file.title).toBe("Descripción del proyecto");
    expect(file.html).toContain("&lt;script&gt;");
    expect(file.html).not.toContain("<script>alert");
    expect(file.html).toContain('data-spec-link="modules/backend/01-stack.md"');
    expect(file.headings[0]).toMatchObject({ level: 1, text: "Descripción del proyecto" });
  });

  test("normalizes internal spec links to paths from the specs root", async () => {
    const response = await fetch(
      `${studio.address.url}/api/specs/file?path=${encodeURIComponent("modules/backend/01-stack.md")}`
    );
    const file = (await response.json()) as SpecFile;
    expect(response.status).toBe(200);
    expect(file.html).toContain("<table>");
  });

  test("refuses spec paths that leave the specs root", async () => {
    const traversal = await fetch(
      `${studio.address.url}/api/specs/file?path=${encodeURIComponent("../../etc/passwd")}`
    );
    expect([400, 403]).toContain(traversal.status);

    const absolute = await fetch(
      `${studio.address.url}/api/specs/file?path=${encodeURIComponent("/etc/passwd")}`
    );
    expect(absolute.status).toBe(400);
  });

  test("serves one skill's file list and the content of a file", async () => {
    const listResponse = await fetch(
      `${studio.address.url}/api/skills/files?target=opencode&scope=global&name=create-specs`
    );
    const list = (await listResponse.json()) as SkillFileList;

    expect(listResponse.status).toBe(200);
    expect(listResponse.headers.get("cache-control")).toBe("no-store");
    expect(list.skill).toBe("create-specs");
    expect(list.dir).toBe(join(home, ".config", "opencode", "skills", "create-specs"));
    expect(list.files.map((file) => file.path)).toEqual(["SKILL.md", "command.md"]);

    const contentResponse = await fetch(
      `${studio.address.url}/api/skills/file?target=opencode&scope=global&name=create-specs&path=SKILL.md`
    );
    const content = (await contentResponse.json()) as SkillFileContent;

    expect(contentResponse.status).toBe(200);
    expect(contentResponse.headers.get("x-content-type-options")).toBe("nosniff");
    expect(contentResponse.headers.get("cache-control")).toBe("no-store");
    expect(content.path).toBe("SKILL.md");
    expect(content.kind).toBe("markdown");
    expect(content.text).toContain("name: create-specs");
    expect(content.html).toContain("<h1");
    expect(content.html).not.toContain("name: create-specs");
  });

  test("maps skill file errors to 400, 403, 404 and 415", async () => {
    const base = `${studio.address.url}/api/skills/file?target=opencode&scope=global&name=create-specs`;

    // Parámetros obligatorios faltantes.
    expect(
      (await fetch(`${studio.address.url}/api/skills/files?target=opencode`)).status
    ).toBe(400);
    expect(
      (await fetch(`${studio.address.url}/api/skills/files?name=create-specs`)).status
    ).toBe(400);
    expect((await fetch(base)).status).toBe(400);

    // `invalid`: target desconocido.
    const unknownTarget = await fetch(
      `${studio.address.url}/api/skills/files?target=emacs&scope=global&name=create-specs`
    );
    expect(unknownTarget.status).toBe(400);
    expect(((await unknownTarget.json()) as { code: string }).code).toBe("invalid");

    // `outside`: traversal y symlink plantado adentro de la skill.
    const traversal = await fetch(`${base}&path=${encodeURIComponent("../../etc/passwd")}`);
    expect([400, 403]).toContain(traversal.status);
    expect((await fetch(`${base}&path=enlace.md`)).status).toBe(403);

    // `missing`: la skill no existe.
    expect(
      (
        await fetch(
          `${studio.address.url}/api/skills/files?target=opencode&scope=global&name=no-existe`
        )
      ).status
    ).toBe(404);

    // `unsupported`: extensión fuera de la allowlist.
    expect((await fetch(`${base}&path=diagrama.png`)).status).toBe(415);
  });

  test("reports a missing spec file as 404 and a bad extension as 415", async () => {
    const missing = await fetch(
      `${studio.address.url}/api/specs/file?path=${encodeURIComponent("docs/nope.md")}`
    );
    expect(missing.status).toBe(404);

    const unsupported = await fetch(
      `${studio.address.url}/api/specs/file?path=${encodeURIComponent("docs/diagrama.png")}`
    );
    expect(unsupported.status).toBe(415);
  });

  test("serves image assets with their content type, nosniff and no-store", async () => {
    for (const [path, contentType] of [
      ["docs/diagrama.png", "image/png"],
      ["docs/grafico.jpg", "image/jpeg"],
      ["docs/plano.webp", "image/webp"],
    ]) {
      const response = await fetch(
        `${studio.address.url}/api/specs/asset?path=${encodeURIComponent(path)}`
      );
      const body = new Uint8Array(await response.arrayBuffer());
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe(contentType);
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("cache-control")).toBe("no-store");
      if (path.endsWith(".png")) expect(Array.from(body)).toEqual(Array.from(PNG_BYTES));
      else expect(body.byteLength).toBeGreaterThan(0);
    }
  });

  test("maps image asset errors and keeps the route read-only", async () => {
    const base = `${studio.address.url}/api/specs/asset`;

    expect((await fetch(`${base}`)).status).toBe(400);
    expect((await fetch(`${base}?path=`)).status).toBe(400);
    expect((await fetch(`${base}?path=${encodeURIComponent("docs/nope.png")}`)).status).toBe(404);
    expect((await fetch(`${base}?path=${encodeURIComponent("/etc/passwd")}`)).status).toBe(400);
    expect(
      (await fetch(`${base}?path=${encodeURIComponent("../../etc/passwd")}`)).status
    ).toBe(403);
    expect((await fetch(`${base}?path=${encodeURIComponent("docs/escape.png")}`)).status).toBe(403);
    expect((await fetch(`${base}?path=${encodeURIComponent("docs/logo.svg")}`)).status).toBe(415);
    expect((await fetch(`${base}?path=${encodeURIComponent("docs/01-descripcion.md")}`)).status).toBe(415);

    const post = await fetch(`${base}?path=${encodeURIComponent("docs/diagrama.png")}`, {
      method: "POST",
    });
    expect(post.status).toBe(405);
    expect(post.headers.get("allow")).toBe("GET, HEAD");
  });

  test("serves the eight design systems report with gallery metadata", async () => {
    const response = await fetch(`${studio.address.url}/api/design`);
    const report = (await response.json()) as {
      available: boolean;
      repoRoot: string | null;
      systems: Array<{
        id: string;
        name: string;
        title: string;
        brief: string;
        galleryAvailable: boolean;
        galleryPath: string | null;
      }>;
    };

    expect(response.status).toBe(200);
    expect(report.available).toBe(true);
    expect(report.repoRoot).not.toBeNull();
    const projectReport = report as typeof report & {
      project: {
        found: boolean;
        systems: Array<{
          id: string;
          name: string;
          title: string;
          hasGallery: boolean;
          galleryPath: string;
          dashboards: Array<{
            slug: string;
            label: string;
            path: string;
            hasIndex: boolean;
          }>;
        }>;
      };
    };
    expect(projectReport.project.found).toBe(true);
    expect(projectReport.project.systems.map((system) => system.id)).toEqual([
      "md3",
      "mi-cafe",
    ]);
    expect(projectReport.project.systems[0]).toMatchObject({
      id: "md3",
      name: "MD3",
      title: "MD3 del proyecto",
      hasGallery: true,
      galleryPath: "design/design-system/md3/index.html",
    });
    expect(projectReport.project.systems[0]?.dashboards).toEqual([
      {
        slug: "pos",
        label: "Punto de venta",
        path: "design/design-system/md3/dashboard/pos/index.html",
        hasIndex: true,
      },
    ]);

    expect(report.systems).toHaveLength(8);
    expect(report.systems.map((system) => system.id)).toEqual([
      "md3",
      "hig",
      "skillset",
      "skeleton",
      "pastel",
      "console",
      "fluent",
      "cajora",
    ]);
    expect(report.systems.map((system) => system.id)).toContain("cajora");
    for (const system of report.systems) {
      expect(system.title.length).toBeGreaterThan(0);
      expect(system.brief.length).toBeGreaterThan(0);
      expect(system.galleryAvailable).toBe(true);
      if (system.id === "cajora") {
        expect(system.galleryPath).toBe("galleries/cajora-gallery/01-galeria-cajora.html");
      } else {
        expect(system.galleryPath).toContain(`galleries/${system.id}-gallery/`);
      }
      expect("apps" in system).toBe(false);
    }
  });

  test("serves the Cajora design gallery as HTML", async () => {
    const response = await fetch(`${studio.address.url}/api/design/gallery?system=cajora`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(html).toContain("Cajora · Galería de componentes");
  });

  test("serves a design gallery as HTML with an iframe-compatible CSP", async () => {
    const response = await fetch(`${studio.address.url}/api/design/gallery?system=md3`);
    const html = await response.text();
    const csp = response.headers.get("content-security-policy") ?? "";

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(html).toContain("Material Design 3");
    expect(html).toContain("<!DOCTYPE html>");
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("style-src 'unsafe-inline'");
    expect(csp).toContain("script-src 'unsafe-inline'");
    expect(csp).toContain("img-src 'self' data:");
    expect(csp).toContain("font-src 'self' data:");
    expect(csp).toContain("base-uri 'none'");
    expect(csp).toContain("form-action 'none'");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(response.headers.get("x-frame-options")).toBe("SAMEORIGIN");
  });

  test("maps design gallery errors and keeps the gallery read-only", async () => {
    const base = `${studio.address.url}/api/design/gallery`;

    expect((await fetch(base)).status).toBe(400);
    expect((await fetch(`${base}?system=`)).status).toBe(400);
    expect((await fetch(`${base}?system=nope`)).status).toBe(404);
    expect((await fetch(`${base}?system=..%2Fetc`)).status).toBe(400);

    const unknownAsset = await fetch(`${studio.address.url}/api/design/asset?system=md3&app=barberia`);
    expect(unknownAsset.status).toBe(404);
    await unknownAsset.text();

    const post = await fetch(`${base}?system=md3`, { method: "POST" });
    expect(post.status).toBe(405);
    expect(post.headers.get("allow")).toBe("GET, HEAD");
  });

  test("design routes reject writes with 405", async () => {
    for (const path of ["/api/design", "/api/design/gallery?system=md3"]) {
      const response = await fetch(`${studio.address.url}${path}`, { method: "POST" });
      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe("GET, HEAD");
    }
  });

  test("serves project design files with CSP for HTML and safe types for assets", async () => {
    const html = await fetch(`${studio.address.url}/design-project/md3/index.html`);
    const htmlText = await html.text();
    const csp = html.headers.get("content-security-policy") ?? "";
    expect(html.status).toBe(200);
    expect(html.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(html.headers.get("x-content-type-options")).toBe("nosniff");
    expect(html.headers.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(html.headers.get("cache-control")).toBe("no-store");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(htmlText).toContain("Galería del proyecto");

    const dashboard = await fetch(
      `${studio.address.url}/design-project/md3/dashboard/pos/index.html`
    );
    expect(dashboard.status).toBe(200);
    expect(dashboard.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await dashboard.text()).toContain("punto de venta");

    const subpage = await fetch(`${studio.address.url}/design-project/md3/dashboard/pos/ventas.html`);
    expect(subpage.status).toBe(200);
    expect(subpage.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await subpage.text()).toContain("ventas");

    const script = await fetch(
      `${studio.address.url}/design-project/md3/dashboard/pos/assets/app.js`
    );
    expect(script.status).toBe(200);
    expect(script.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    expect(script.headers.get("x-content-type-options")).toBe("nosniff");
    expect(script.headers.get("content-security-policy")).toBeNull();
    expect(await script.text()).toBe("console.log('pos');");
  });

  test("serves a custom project design system, its dashboard, assets and report entry", async () => {
    const base = `${studio.address.url}/design-project/mi-cafe`;
    const reportResponse = await fetch(`${studio.address.url}/api/design`);
    const report = (await reportResponse.json()) as {
      project: {
        systems: Array<{
          id: string;
          name: string;
          title: string;
          brief?: string;
          hasGallery: boolean;
          galleryPath: string;
          dashboards: Array<{
            slug: string;
            label: string;
            path: string;
            hasIndex: boolean;
          }>;
        }>;
      };
    };
    expect(report.project.systems.find((system) => system.id === "mi-cafe")).toEqual({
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
    });

    const html = await fetch(`${base}/index.html`);
    const csp = html.headers.get("content-security-policy") ?? "";
    expect(html.status).toBe(200);
    expect(html.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(html.headers.get("x-content-type-options")).toBe("nosniff");
    expect(html.headers.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(await html.text()).toContain("galería mi café");

    const dashboard = await fetch(`${base}/dashboard/pos/index.html`);
    expect(dashboard.status).toBe(200);
    expect(dashboard.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(dashboard.headers.get("content-security-policy") ?? "").toContain(
      "frame-ancestors 'self'"
    );
    expect(await dashboard.text()).toContain("punto de venta mi café");

    const script = await fetch(`${base}/assets/app.js`);
    expect(script.status).toBe(200);
    expect(script.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    expect(script.headers.get("x-content-type-options")).toBe("nosniff");
    expect(script.headers.get("content-security-policy")).toBeNull();
    expect(await script.text()).toBe("console.log('cafe');");
  });

  test("confines project design routes and maps errors", async () => {
    const base = `${studio.address.url}/design-project`;

    expect([400, 403, 404]).toContain(await rawRequest("/design-project/md3/../../etc/passwd"));
    const traversal = await fetch(`${base}/md3/%2e%2e%2f%2e%2e%2fetc%2fpasswd`);
    expect([400, 403, 404]).toContain(traversal.status);
    expect(await traversal.text()).not.toContain("root:");
    expect(await rawRequest("/design-project/md3//etc/passwd")).toBe(400);
    const escaped = await fetch(`${base}/md3/escape.txt`);
    expect([400, 403, 404]).toContain(escaped.status);
    expect(await escaped.text()).not.toContain("secreto del sistema");

    const customTraversal = await fetch(`${base}/mi-cafe/%2e%2e%2fmd3%2findex.html`);
    expect([400, 403, 404]).toContain(customTraversal.status);
    expect(await customTraversal.text()).not.toContain("Galería del proyecto");
    expect((await fetch(`${base}/..%2findex.html`)).status).toBe(400);
    expect((await fetch(`${base}/MI-CAFE/index.html`)).status).toBe(400);
    expect((await fetch(`${base}/mi_cafe/index.html`)).status).toBe(400);

    expect((await fetch(`${base}/nope/index.html`)).status).toBe(404);
    expect((await fetch(`${base}/md3/nope.html`)).status).toBe(404);
    expect((await fetch(`${base}/md3/notes.md`)).status).toBe(415);

    const post = await fetch(`${base}/md3/index.html`, { method: "POST" });
    expect(post.status).toBe(405);
    expect(post.headers.get("allow")).toBe("GET, HEAD");
  });

  test("answers a project without specs/ without failing", async () => {
    const treeResponse = await fetch(`${emptyStudio.address.url}/api/specs`);
    const tree = (await treeResponse.json()) as SpecsTree;
    expect(treeResponse.status).toBe(200);
    expect(tree.found).toBe(false);
    expect(tree.root).toBeNull();

    const emptyDesign = (await (await fetch(`${emptyStudio.address.url}/api/design`)).json()) as {
      project: { found: boolean; systems: unknown[] };
    };
    expect(emptyDesign.project).toEqual({ found: false, systems: [] });

    const page = await fetch(`${emptyStudio.address.url}/`);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain("fwinit");
  });

  test("rejects writes and unknown routes", async () => {
    const post = await fetch(`${studio.address.url}/api/skills`, { method: "POST" });
    expect(post.status).toBe(405);
    expect(post.headers.get("allow")).toBe("GET, HEAD");

    const assetPost = await fetch(`${studio.address.url}/api/specs/asset?path=docs/diagrama.png`, {
      method: "POST",
    });
    expect(assetPost.status).toBe(405);
    expect(assetPost.headers.get("allow")).toBe("GET, HEAD");

    const put = await fetch(`${studio.address.url}/api/specs`, { method: "PUT" });
    expect(put.status).toBe(405);
    expect(put.headers.get("allow")).toBe("GET, HEAD");

    const del = await fetch(`${studio.address.url}/api/skills/file`, { method: "DELETE" });
    expect(del.status).toBe(405);
    expect(del.headers.get("allow")).toBe("GET, HEAD");

    const unknown = await fetch(`${studio.address.url}/nope`);
    expect(unknown.status).toBe(404);
    const unknownPost = await fetch(`${studio.address.url}/nope`, { method: "POST" });
    expect(unknownPost.status).toBe(404);
  });

  test("removed write and agent routes answer 404 without touching the disk", async () => {
    const removed: Array<[string, string]> = [
      ["POST", "/api/skills/install"],
      ["GET", "/api/skills/install?name=create-specs"],
      ["POST", "/api/skills/run"],
      ["POST", "/api/skills/run/cancel"],
      ["GET", "/api/skills/run?id=abc"],
      ["GET", "/api/skills/run/abc"],
      ["GET", "/api/skills/runs"],
      ["GET", "/api/skills/models?agent=pi"],
      ["POST", "/api/designs/ai"],
      ["GET", "/api/designs/ai/config"],
      ["POST", "/api/designs/ai/models"],
      ["GET", "/api/designs/chats?slug=missing"],
      ["GET", "/api/designs/checkpoints?slug=missing"],
    ];
    for (const [method, path] of removed) {
      const response = await fetch(`${studio.address.url}${path}`, {
        method,
        headers: { "content-type": "application/json" },
        body: method === "POST" ? "{}" : undefined,
      });
      expect(response.status).toBe(404);
      expect(response.headers.get("allow")).toBeNull();
      await response.text();
    }

    const tree = (await (await fetch(`${studio.address.url}/api/specs`)).json()) as SpecsTree;
    expect(tree.found).toBe(true);
    expect(tree.totals.files).toBe(7);
  });

  test("never exposes an install token or run wiring in the document or meta", async () => {
    const response = await fetch(`${studio.address.url}/`);
    const html = await response.text();
    expect(html).not.toContain("installToken");
    expect(html).not.toContain("data-run-history");
    expect(html).not.toContain("data-run-panel");
    expect(html).not.toContain("run-history");

    const metaResponse = await fetch(`${studio.address.url}/api/meta`);
    const meta = (await metaResponse.json()) as Record<string, unknown>;
    expect(meta.version).toBe("9.9.9");
    expect(meta.projectRoot).toBe(projectRoot);
    expect(meta.home).toBe(home);
    expect(meta.platform).toBe(process.platform);
    expect(meta).not.toHaveProperty("install");
    expect(meta).not.toHaveProperty("installToken");
  });

  test("exposes the project root and version for the status bar", async () => {
    const response = await fetch(`${studio.address.url}/api/meta`);
    const meta = (await response.json()) as {
      version: string;
      projectRoot: string;
      home: string;
    };
    expect(meta.version).toBe("9.9.9");
    expect(meta.projectRoot).toBe(projectRoot);
    expect(meta.home).toBe(home);
  });

  function writeJson(
    path: string,
    method: string,
    body?: unknown,
    headers: Record<string, string> = {}
  ): Promise<Response> {
    const init: RequestInit = {
      method,
      headers: {
        "content-type": "application/json",
        ...headers,
      },
    };
    if (body !== undefined) init.body = JSON.stringify(body);
    return fetch(`${studio.address.url}${path}`, init);
  }

  function rawRequest(path: string, host?: string): Promise<number> {
    const address = new URL(studio.address.url);
    return new Promise((resolveStatus, rejectRequest) => {
      const request = httpRequest(
        {
          host: address.hostname,
          port: address.port,
          path,
          headers: host ? { host } : {},
        },
        (response) => {
          response.resume();
          response.on("end", () => resolveStatus(response.statusCode ?? 0));
        }
      );
      request.on("error", rejectRequest);
      request.end();
    });
  }

  test("creates, lists, duplicates, edits, previews and deletes designs over HTTP", async () => {
    const createdResponse = await writeJson("/api/designs", "POST", {
      name: "Mi Landing Studio",
      designSystem: "md3",
    });
    const created = (await createdResponse.json()) as {
      slug: string;
      name: string;
      designSystem: string | null;
      createdAt: string;
      updatedAt: string;
    };
    expect(createdResponse.status).toBe(201);
    expect(created.slug).toBe("mi-landing-studio");
    expect(created.name).toBe("Mi Landing Studio");
    expect(created.designSystem).toBe("md3");

    const list = (await (await fetch(`${studio.address.url}/api/designs`)).json()) as {
      designs: Array<{ slug: string; name: string; designSystem: string | null }>;
    };
    expect(list.designs.find((entry) => entry.slug === created.slug)).toMatchObject({
      slug: created.slug,
      name: "Mi Landing Studio",
      designSystem: "md3",
    });

    const duplicateResponse = await writeJson("/api/designs/duplicate", "POST", {
      slug: created.slug,
      name: "Mi Landing Copia",
    });
    const duplicate = (await duplicateResponse.json()) as { slug: string; name: string };
    expect(duplicateResponse.status).toBe(201);
    expect(duplicate.slug).toBe("mi-landing-copia");
    expect(duplicate.name).toBe("Mi Landing Copia");

    const html = "<!doctype html><html><body><h1>Hola</h1></body></html>";
    const putResponse = await writeJson("/api/designs/file", "PUT", {
      slug: created.slug,
      path: "index.html",
      content: html,
    });
    const putResult = (await putResponse.json()) as {
      ok: boolean;
      bytes: number;
      updatedAt: string;
    };
    expect(putResponse.status).toBe(200);
    expect(putResult.ok).toBe(true);
    expect(putResult.bytes).toBe(Buffer.byteLength(html));
    expect(putResult.updatedAt).toBeString();

    const readResponse = await fetch(
      `${studio.address.url}/api/designs/file?slug=${created.slug}&path=index.html`
    );
    const readResult = (await readResponse.json()) as { path: string; content: string };
    expect(readResponse.status).toBe(200);
    expect(readResult.path).toBe("index.html");
    expect(readResult.content).toBe(html);

    const preview = await fetch(
      `${studio.address.url}/design-preview/${created.slug}/index.html`
    );
    const previewHtml = await preview.text();
    const csp = preview.headers.get("content-security-policy") ?? "";
    expect(preview.status).toBe(200);
    expect(preview.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(preview.headers.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain("font-src 'self' data:");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(previewHtml).toContain("<h1>Hola</h1>");

    const styles = await fetch(`${studio.address.url}/design-preview/${created.slug}/styles.css`);
    expect(styles.status).toBe(200);
    expect(styles.headers.get("content-type")).toBe("text/css; charset=utf-8");
    expect(await styles.text()).toContain("box-sizing");

    const pngData = Buffer.from(PNG_BYTES).toString("base64");
    const assetResponse = await writeJson("/api/designs/asset", "POST", {
      slug: created.slug,
      name: "Logo Principal.PNG",
      mime: "image/png",
      dataBase64: pngData,
    });
    const asset = (await assetResponse.json()) as { path: string; url: string };
    expect(assetResponse.status).toBe(201);
    expect(asset.path).toBe("assets/logo-principal.png");
    expect(asset.url).toContain("/api/designs/asset?slug=mi-landing-studio&path=assets%2Flogo-principal.png");

    const assetBytes = await fetch(`${studio.address.url}${asset.url}`);
    expect(assetBytes.status).toBe(200);
    expect(assetBytes.headers.get("content-type")).toBe("image/png");
    expect(assetBytes.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Array.from(new Uint8Array(await assetBytes.arrayBuffer()))).toEqual(
      Array.from(PNG_BYTES)
    );

    const previewAsset = await fetch(
      `${studio.address.url}/design-preview/${created.slug}/${asset.path}`
    );
    expect(previewAsset.status).toBe(200);
    expect(previewAsset.headers.get("content-type")).toBe("image/png");
    expect(Array.from(new Uint8Array(await previewAsset.arrayBuffer()))).toEqual(
      Array.from(PNG_BYTES)
    );

    const deleteAsset = await writeJson(
      `/api/designs/asset?slug=${created.slug}&path=${encodeURIComponent(asset.path)}`,
      "DELETE"
    );
    expect(deleteAsset.status).toBe(200);
    expect((await fetch(`${studio.address.url}${asset.url}`)).status).toBe(404);

    for (const slug of [created.slug, duplicate.slug]) {
      const deleted = await writeJson(`/api/designs?slug=${slug}`, "DELETE");
      expect(deleted.status).toBe(200);
    }
    const gone = await fetch(
      `${studio.address.url}/api/designs/file?slug=${created.slug}&path=index.html`
    );
    expect(gone.status).toBe(404);
  });

  test("confines design endpoints and keeps read routes method-restricted", async () => {
    const created = await writeJson("/api/designs", "POST", {
      name: "Confined Design",
      designSystem: "md3",
    });
    const { slug } = (await created.json()) as { slug: string };
    try {
      const traversal = await fetch(
        `${studio.address.url}/api/designs/file?slug=${slug}&path=${encodeURIComponent("../design.json")}`
      );
      expect([400, 403]).toContain(traversal.status);
      const absolute = await fetch(
        `${studio.address.url}/api/designs/file?slug=${slug}&path=${encodeURIComponent("/etc/passwd")}`
      );
      expect(absolute.status).toBe(400);
      const previewTraversal = await fetch(
        `${studio.address.url}/design-preview/${slug}/%2e%2e%2fdesign.json`
      );
      expect([400, 403, 404]).toContain(previewTraversal.status);
      const previewOutside = await fetch(
        `${studio.address.url}/design-preview/${slug}/../../etc/passwd`
      );
      expect([400, 403, 404]).toContain(previewOutside.status);
      const assetTraversal = await fetch(
        `${studio.address.url}/api/designs/asset?slug=${slug}&path=${encodeURIComponent("assets/../design.json")}`
      );
      expect([400, 403]).toContain(assetTraversal.status);

      const wrongType = await fetch(`${studio.address.url}/api/designs`, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ name: "Nope" }),
      });
      expect(wrongType.status).toBe(415);

      const badOrigin = await fetch(`${studio.address.url}/api/designs`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://evil.example",
        },
        body: JSON.stringify({ name: "Nope" }),
      });
      expect(badOrigin.status).toBe(403);
      expect(badOrigin.headers.get("access-control-allow-origin")).toBeNull();

      const goodOrigin = await fetch(`${studio.address.url}/api/designs`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: `http://localhost:${studio.address.port}`,
        },
        body: JSON.stringify({ name: "Origen OK", designSystem: "md3" }),
      });
      expect(goodOrigin.status).toBe(201);
      const good = (await goodOrigin.json()) as { slug: string };
      await writeJson(`/api/designs?slug=${good.slug}`, "DELETE");

      const invalidJson = await fetch(`${studio.address.url}/api/designs`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      });
      expect(invalidJson.status).toBe(400);

      const tooBig = await writeJson("/api/designs/file", "PUT", {
        slug,
        path: "styles.css",
        content: "a".repeat(2 * 1024 * 1024 + 1),
      });
      expect([400, 413]).toContain(tooBig.status);

      const readRoutePost = await fetch(`${studio.address.url}/api/specs`, { method: "POST" });
      expect(readRoutePost.status).toBe(405);
      expect(readRoutePost.headers.get("allow")).toBe("GET, HEAD");

      const previewPost = await fetch(
        `${studio.address.url}/design-preview/${slug}/index.html`,
        { method: "POST" }
      );
      expect(previewPost.status).toBe(405);
      expect(previewPost.headers.get("allow")).toBe("GET, HEAD");
    } finally {
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  test("enforces installed project systems when creating designs over HTTP", async () => {
    const listBefore = (await (await fetch(`${studio.address.url}/api/designs`)).json()) as {
      designs: Array<{ slug: string }>;
    };
    const rejected = await writeJson("/api/designs", "POST", {
      name: "Landing Cajora",
      designSystem: "cajora",
    });
    expect(rejected.status).toBe(400);
    const rejectedBody = (await rejected.json()) as { error: string };
    expect(rejectedBody.error).toContain("cajora");
    expect(rejectedBody.error).toContain("md3");
    expect(rejectedBody.error).toContain("mi-cafe");

    const missingSeveral = await writeJson("/api/designs", "POST", { name: "Sin sistema" });
    expect(missingSeveral.status).toBe(400);
    const missingSeveralBody = (await missingSeveral.json()) as { error: string };
    expect(missingSeveralBody.error).toContain("md3");
    expect(missingSeveralBody.error).toContain("mi-cafe");

    const listAfter = (await (await fetch(`${studio.address.url}/api/designs`)).json()) as {
      designs: Array<{ slug: string }>;
    };
    expect(listAfter.designs.map((entry) => entry.slug)).toEqual(
      listBefore.designs.map((entry) => entry.slug)
    );

    const soloRoot = await makeDir("fwinit-studio-solo-");
    await mkdir(join(soloRoot, "design", "design-system", "md3"), { recursive: true });
    await writeFile(
      join(soloRoot, "design", "design-system", "md3", "index.html"),
      "<!doctype html><html><head><title>MD3</title></head><body>galería</body></html>",
      "utf8"
    );
    const soloStudio = await startStudio({
      port: 0,
      projectRoot: soloRoot,
      home,
      open: false,
      version: "9.9.9",
    });
    try {
      const defaultedResponse = await fetch(`${soloStudio.address.url}/api/designs`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Solo MD3" }),
      });
      expect(defaultedResponse.status).toBe(201);
      const defaulted = (await defaultedResponse.json()) as {
        slug: string;
        designSystem: string | null;
      };
      expect(defaulted.designSystem).toBe("md3");
    } finally {
      await soloStudio.close();
    }

    const emptyCreatedResponse = await fetch(`${emptyStudio.address.url}/api/designs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Sin sistemas" }),
    });
    expect(emptyCreatedResponse.status).toBe(201);
    const emptyCreated = (await emptyCreatedResponse.json()) as {
      slug: string;
      designSystem: string | null;
    };
    expect(emptyCreated.designSystem).toBeNull();
    await fetch(`${emptyStudio.address.url}/api/designs?slug=${emptyCreated.slug}`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
    });
  });

  test("serves HTML-authored designs as-is without regenerating their preview", async () => {
    const root = await makeDir("fwinit-studio-html-design-");
    const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Panel HTML</title>
<style>@media (max-width: 860px) { .sidebar { display: none; } }</style>
</head>
<body><aside class="sidebar">Sidebar</aside><script>window.__panel = true;</script></body>
</html>
`;
    await mkdir(join(root, "design", "panel-html"), { recursive: true });
    await writeFile(join(root, "design", "panel-html", "index.html"), html, "utf8");
    await writeFile(
      join(root, "design", "panel-html", "design.json"),
      `${JSON.stringify({ title: "Panel HTML", html: true }, null, 2)}\n`,
      "utf8"
    );
    const htmlStudio = await startStudio({
      port: 0,
      projectRoot: root,
      home,
      open: false,
      version: "9.9.9",
    });
    try {
      const preview = await fetch(`${htmlStudio.address.url}/design-preview/panel-html/index.html`);
      expect(preview.status).toBe(200);
      expect(preview.headers.get("content-type")).toBe("text/html; charset=utf-8");
      expect(preview.headers.get("x-frame-options")).toBe("SAMEORIGIN");
      expect(await preview.text()).toBe(html);

      const repeated = await fetch(`${htmlStudio.address.url}/design-preview/panel-html/index.html`);
      expect(await repeated.text()).toBe(html);
      expect(await readFile(join(root, "design", "panel-html", "index.html"), "utf8")).toBe(html);

      const savedJson = JSON.parse(
        await readFile(join(root, "design", "panel-html", "design.json"), "utf8")
      ) as Record<string, unknown>;
      expect(savedJson.html).toBe(true);
      expect(savedJson.title).toBe("Panel HTML");
      expect(savedJson.blocks).toBeUndefined();

      const list = (await (await fetch(`${htmlStudio.address.url}/api/designs`)).json()) as {
        designs: Array<{ slug: string; name: string; html?: boolean }>;
      };
      expect(list.designs.find((entry) => entry.slug === "panel-html")).toMatchObject({
        slug: "panel-html",
        name: "Panel HTML",
        html: true,
      });

      const file = (await (
        await fetch(`${htmlStudio.address.url}/api/designs/file?slug=panel-html&path=index.html`)
      ).json()) as { content: string };
      expect(file.content).toBe(html);
    } finally {
      await htmlStudio.close();
    }
  });

  test("extends the design catalog with palette tokens and fontFamily", async () => {
    const response = await fetch(`${studio.address.url}/api/design`);
    const report = (await response.json()) as {
      systems: Array<{
        id: string;
        palette?: Array<{ token: string; hex: string }>;
        fontFamily?: string;
      }>;
    };
    expect(response.status).toBe(200);
    expect(report.systems).toHaveLength(8);
    for (const system of report.systems) {
      expect(Array.isArray(system.palette), system.id).toBe(true);
      expect((system.palette ?? []).length, system.id).toBeGreaterThanOrEqual(4);
      for (const entry of system.palette ?? []) {
        expect(entry.token, system.id).toStartWith("--");
        expect(entry.hex, system.id).toMatch(/^#[0-9A-Fa-f]{3,8}$/);
      }
      expect(typeof system.fontFamily, system.id).toBe("string");
      expect((system.fontFamily ?? "").length, system.id).toBeGreaterThan(0);
    }
  });

  test("rejects a foreign Host header", async () => {
    expect(await rawRequest("/", "evil.example")).toBe(403);
    expect(await rawRequest("/api/specs", "attacker.test:4321")).toBe(403);
    expect(await rawRequest("/", `127.0.0.1:${studio.address.port}`)).toBe(200);
    expect(await rawRequest("/", `localhost:${studio.address.port}`)).toBe(200);
  });

  test("answers malformed percent-encoding with 400", async () => {
    expect(await rawRequest("/%")).toBe(400);
    expect(await rawRequest("/api/specs/%zz")).toBe(400);
  });

  test("never renders a spec frontmatter block as document content", async () => {
    const response = await fetch(
      `${studio.address.url}/api/specs/file?path=${encodeURIComponent("docs/03-con-frontmatter.md")}`
    );
    const file = (await response.json()) as SpecFile;

    expect(response.status).toBe(200);
    expect(file.title).toBe("Guía");
    expect(file.html).not.toContain("owner: equipo");
    expect(file.html).toContain("<p>Cuerpo.</p>");
    // El markdown crudo se conserva para cualquier consumidor que lo necesite.
    expect(file.markdown).toContain("owner: equipo");
    expect(file.warnings).toEqual([]);
  });
});


describe("studio desktop core", () => {
  const crypto = globalThis.crypto;

  test("exposes health, projects registry, templates and project resolution", async () => {
    const configDir = await makeDir("fwinit-studio-projects-");
    const resourcesRoot = resolve(import.meta.dir, "../../..");
    const studios: StudioServer[] = [];
    const start = async (extra: Record<string, unknown> = {}) => {
      const instance = await startStudio({
        port: 0,
        projectRoot,
        home,
        open: false,
        version: "9.9.9",
        projectsConfigPath: join(configDir, "projects.json"),
        resourcesRoot,
        ...extra,
      });
      studios.push(instance);
      return instance;
    };
    const instance = await start();
    try {
      const healthResponse = await fetch(`${instance.address.url}/api/health`);
      const health = (await healthResponse.json()) as {
        ok: boolean;
        version: string;
        resources: {
          root: string | null;
          templates: string | null;
          galleries: string | null;
          skills: string | null;
        };
        projects: string;
      };
      expect(healthResponse.status).toBe(200);
      expect(health.ok).toBe(true);
      expect(health.version).toBe("9.9.9");
      expect(health.resources.root).toBe(resourcesRoot);
      expect(health.resources.templates).toBe(join(resourcesRoot, "templates"));
      expect(health.resources.galleries).toBe(join(resourcesRoot, "galleries"));
      expect(health.resources.skills).toBe(join(resourcesRoot, "skills"));
      expect(health.projects).toBe(resolve(join(configDir, "projects.json")));

      const templatesResponse = await fetch(`${instance.address.url}/api/templates`);
      const templatesBody = (await templatesResponse.json()) as {
        templates: Array<{ slug: string; name: string; layer: string; runtime: string }>;
      };
      expect(templatesResponse.status).toBe(200);
      expect(templatesBody.templates.map((entry) => entry.slug)).toContain("express");
      expect(templatesBody.templates.map((entry) => entry.slug)).toContain("md3");
      for (const entry of templatesBody.templates) {
        expect(entry.name.length).toBeGreaterThan(0);
        expect(["backend", "frontend"]).toContain(entry.layer);
        expect(entry.runtime.length).toBeGreaterThan(0);
      }

      const emptyResponse = await fetch(`${instance.address.url}/api/projects`);
      expect(await emptyResponse.json()).toEqual({ projects: [], current: null });

      const projectA = await makeDir("fwinit-studio-proj-a-");
      const projectB = await makeDir("fwinit-studio-proj-b-");
      await writeFile(join(projectA, "specs-placeholder.txt"), "a", "utf8");

      const invalidRelative = await fetch(`${instance.address.url}/api/projects`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path: "relative/path" }),
      });
      expect(invalidRelative.status).toBe(400);
      expect(((await invalidRelative.json()) as { error: string }).error.length).toBeGreaterThan(0);

      const invalidMissing = await fetch(`${instance.address.url}/api/projects`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path: join(configDir, "does-not-exist") }),
      });
      expect(invalidMissing.status).toBe(400);
      await invalidMissing.text();

      const postJson = (path: string, body: unknown) =>
        fetch(`${instance.address.url}${path}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });

      const registerA = await postJson("/api/projects", { path: projectA });
      expect(registerA.status).toBe(201);
      const registeredA = ((await registerA.json()) as { project: { id: string; path: string } })
        .project;
      expect(registeredA.id).toMatch(/^[a-z0-9-]+-[0-9a-f]{8}$/);
      expect(registeredA.path).toBe(await (await import("node:fs/promises")).realpath(projectA));

      const registerB = await postJson("/api/projects", { path: projectB });
      expect(registerB.status).toBe(201);
      const registeredB = ((await registerB.json()) as { project: { id: string } }).project;

      const listed = (await (await fetch(`${instance.address.url}/api/projects`)).json()) as {
        projects: Array<{ id: string; path: string }>;
        current: null;
      };
      expect(listed.current).toBeNull();
      expect(listed.projects.map((entry) => entry.id)).toEqual([
        registeredA.id,
        registeredB.id,
      ]);

      const metaB = (await (
        await fetch(`${instance.address.url}/api/meta?project=${registeredB.id}`)
      ).json()) as { projectRoot: string };
      expect(metaB.projectRoot).toBe(resolve(projectB));
      const metaDefault = (await (
        await fetch(`${instance.address.url}/api/meta`)
      ).json()) as { projectRoot: string };
      expect(metaDefault.projectRoot).toBe(projectRoot);
      const metaMissingProject = (await (
        await fetch(`${instance.address.url}/api/meta?project=unknown-id`)
      ).json()) as { projectRoot: string };
      expect(metaMissingProject.projectRoot).toBe(projectRoot);

      const scopedStudio = await start({ projectRoot: projectA, projectScoped: true });
      const scopedListing = (await (
        await fetch(`${scopedStudio.address.url}/api/projects`)
      ).json()) as { projects: Array<{ id: string }>; current: { id: string } | null };
      expect(scopedListing.current?.id).toBe(registeredA.id);
      const scopedHtml = await (
        await fetch(`${scopedStudio.address.url}/`)
      ).text();
      expect(scopedHtml).toContain('"projectScoped":true');

      const deleted = await fetch(
        `${instance.address.url}/api/projects/${registeredA.id}`,
        { method: "DELETE" }
      );
      expect(deleted.status).toBe(200);
      expect(await deleted.json()).toEqual({ ok: true });
      const deleteAgain = await fetch(
        `${instance.address.url}/api/projects/${registeredA.id}`,
        { method: "DELETE" }
      );
      expect(deleteAgain.status).toBe(404);
      expect(((await deleteAgain.json()) as { error: string }).error.length).toBeGreaterThan(0);
    } finally {
      await Promise.all(studios.splice(0).map((entry) => entry.close()));
    }
  });

  test("creates a project from a template through the existing scaffold", async () => {
    const configDir = await makeDir("fwinit-studio-create-config-");
    const parentDir = await makeDir("fwinit-studio-create-parent-");
    const resourcesRoot = resolve(import.meta.dir, "../../..");
    const instance = await startStudio({
      port: 0,
      projectRoot,
      home,
      open: false,
      version: "9.9.9",
      projectsConfigPath: join(configDir, "projects.json"),
      resourcesRoot,
    });
    try {
      const createResponse = await fetch(`${instance.address.url}/api/projects/create`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          template: "tauri",
          name: "creado-desde-studio",
          parentDir,
        }),
      });
      const createdBody = (await createResponse.json()) as {
        project: { id: string; name: string; path: string; fwinit: boolean };
      };
      expect(createResponse.status).toBe(201);
      expect(createdBody.project.path).toBe(join(parentDir, "creado-desde-studio"));
      expect(createdBody.project.name).toBe("creado-desde-studio");
      expect(createdBody.project.fwinit).toBe(true);
      expect(existsSync(join(createdBody.project.path, "template.json"))).toBe(true);
      expect(existsSync(join(createdBody.project.path, "package.json"))).toBe(true);

      const listed = (await (await fetch(`${instance.address.url}/api/projects`)).json()) as {
        projects: Array<{ id: string; path: string }>;
      };
      expect(listed.projects.map((entry) => entry.id)).toContain(createdBody.project.id);

      const postCreate = (body: unknown) =>
        fetch(`${instance.address.url}/api/projects/create`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });

      for (const invalid of [
        { template: "no-existe", name: "x", parentDir },
        { template: "tauri", name: "../escape", parentDir },
        { template: "tauri", name: "x", parentDir: join(parentDir, "missing") },
        { template: "tauri", name: "creado-desde-studio", parentDir },
      ]) {
        const response = await postCreate(invalid);
        expect(response.status).toBe(400);
        expect(((await response.json()) as { error: string }).error.length).toBeGreaterThan(0);
      }
    } finally {
      await instance.close();
    }
  });

  test("protects api, previews, assets and static root with the session token", async () => {
    const configDir = await makeDir("fwinit-studio-token-config-");
    const token = crypto.randomUUID().replace(/-/g, "");
    const instance = await startStudio({
      port: 0,
      projectRoot,
      home,
      open: false,
      version: "9.9.9",
      token,
      projectsConfigPath: join(configDir, "projects.json"),
    });
    try {
      const unauthorized = await fetch(`${instance.address.url}/api/health`);
      expect(unauthorized.status).toBe(401);
      expect(((await unauthorized.json()) as { error: string }).error.length).toBeGreaterThan(0);

      for (const path of [
        "/api/projects",
        "/design-preview/any/index.html",
        "/design-project/md3/index.html",
        "/",
      ]) {
        const response = await fetch(`${instance.address.url}${path}`);
        expect(response.status).toBe(401);
        await response.text();
      }

      const bearer = await fetch(`${instance.address.url}/api/health`, {
        headers: { authorization: `Bearer ${token}` },
      });
      expect(bearer.status).toBe(200);
      await bearer.text();

      const header = await fetch(`${instance.address.url}/api/health`, {
        headers: { "X-Fwinit-Token": token },
      });
      expect(header.status).toBe(200);
      await header.text();

      const cookieResponse = await fetch(`${instance.address.url}/api/projects`, {
        headers: { cookie: `fwinit_studio=${token}` },
      });
      expect(cookieResponse.status).toBe(200);
      await cookieResponse.text();

      const wrongQuery = await fetch(`${instance.address.url}/?token=wrong`);
      expect(wrongQuery.status).toBe(401);
      await wrongQuery.text();

      const rootWithToken = await fetch(
        `${instance.address.url}/?token=${encodeURIComponent(token)}`
      );
      const rootHtml = await rootWithToken.text();
      const setCookie = rootWithToken.headers.get("set-cookie") ?? "";
      expect(rootWithToken.status).toBe(200);
      expect(rootWithToken.headers.get("content-type")).toContain("text/html");
      expect(rootHtml).toContain("fwinit");
      expect(setCookie).toContain(`fwinit_studio=${token}`);
      expect(setCookie).toContain("HttpOnly");
      expect(setCookie).toContain("SameSite=Strict");
      expect(setCookie).toContain("Path=/");

      const withCookie = await fetch(`${instance.address.url}/`, {
        headers: { cookie: `fwinit_studio=${token}` },
      });
      expect(withCookie.status).toBe(200);
      await withCookie.text();
    } finally {
      await instance.close();
    }
  });
});

describe("studio project create flow", () => {
  const resourcesRoot = resolve(import.meta.dir, "../../..");

  interface StepChoice {
    value: string;
    label: string;
    hint?: string;
  }

  interface StepDescriptor {
    id: string;
    kind: string;
    message: string;
    help?: string;
    placeholder?: string;
    choices?: StepChoice[];
    default?: unknown;
    canGoBack: boolean;
  }

  interface StepResponse {
    step: StepDescriptor | null;
    ready: boolean;
    plan: string[];
    answers: Record<string, unknown>;
  }

  async function startCreateStudio(): Promise<{
    instance: StudioServer;
    configDir: string;
    postStep: (answers: Record<string, unknown>) => Promise<{ status: number; body: StepResponse & { error?: string } }>;
  }> {
    const configDir = await makeDir("fwinit-studio-flow-config-");
    const instance = await startStudio({
      port: 0,
      projectRoot,
      home,
      open: false,
      version: "9.9.9",
      projectsConfigPath: join(configDir, "projects.json"),
      resourcesRoot,
    });
    const postStep = async (answers: Record<string, unknown>) => {
      const response = await fetch(`${instance.address.url}/api/projects/create/step`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      return {
        status: response.status,
        body: (await response.json()) as StepResponse & { error?: string },
      };
    };
    return { instance, configDir, postStep };
  }

  test("describes every conditional step from the shared CLI flow", async () => {
    const { instance, postStep } = await startCreateStudio();
    try {
      const first = await postStep({});
      expect(first.status).toBe(200);
      expect(first.body.ready).toBe(false);
      expect(first.body.step?.id).toBe("scope");
      expect(first.body.step?.kind).toBe("list");
      expect(first.body.step?.message.length).toBeGreaterThan(0);
      expect(first.body.step?.canGoBack).toBe(false);
      const scopeValues = (first.body.step?.choices ?? []).map((choice) => choice.value);
      expect(scopeValues).toContain("fullstack");
      expect(scopeValues).toContain("frontend");
      expect(scopeValues).toContain("backend");
      expect(first.body.plan).toContain("scope");

      const backend = await postStep({ scope: "fullstack" });
      expect(backend.body.step?.id).toBe("backend-template");
      expect(backend.body.step?.kind).toBe("list");
      expect(backend.body.step?.canGoBack).toBe(true);
      expect((backend.body.step?.choices ?? []).map((choice) => choice.value)).toContain("express");

      const frontend = await postStep({ scope: "fullstack", backendTemplate: "express" });
      expect(frontend.body.step?.id).toBe("frontend-template");
      expect((frontend.body.step?.choices ?? []).map((choice) => choice.value)).toContain("astro");

      const design = await postStep({
        scope: "fullstack",
        backendTemplate: "express",
        frontendTemplate: "astro",
      });
      expect(design.body.step?.id).toBe("design-system");
      expect(design.body.step?.kind).toBe("list");
      const designValues = (design.body.step?.choices ?? []).map((choice) => choice.value);
      expect(designValues[0]).toBe("none");
      expect(designValues).toContain("md3");

      const singleFrontend = await postStep({ scope: "frontend", template: "astro" });
      expect(singleFrontend.body.step?.id).toBe("design-system");
      expect(singleFrontend.body.plan).not.toContain("frontend-template");

      const dashboard = await postStep({ scope: "frontend", template: "md3" });
      expect(dashboard.body.step?.id).toBe("dashboard-app");
      expect(dashboard.body.plan).not.toContain("design-system");
      expect((dashboard.body.step?.choices ?? []).map((choice) => choice.value)).toContain("pos");

      const dashboardName = await postStep({
        scope: "frontend",
        template: "md3",
        dashboardApp: "pos",
      });
      expect(dashboardName.body.step?.id).toBe("project-name");
      expect(dashboardName.body.plan).not.toContain("design-system");
      expect(dashboardName.body.plan).not.toContain("package-manager");
      expect(dashboardName.body.plan).not.toContain("layer-layout");

      const flutter = await postStep({
        scope: "frontend",
        template: "flutter",
        designSystem: "none",
        projectName: "mi_app",
        layerLayout: true,
      });
      expect(flutter.body.step?.id).toBe("flutter-org");
      expect(flutter.body.step?.kind).toBe("input");
      expect(flutter.body.step?.default).toBe("com.example");
    } finally {
      await instance.close();
    }
  });

  test("walks project name, package manager, layout, git, skills, targets and summary", async () => {
    const { instance, postStep } = await startCreateStudio();
    try {
      const base = {
        scope: "frontend",
        template: "astro",
        designSystem: "none",
        projectName: "mi-app",
      };
      const manager = await postStep(base);
      expect(manager.body.step?.id).toBe("package-manager");
      expect(manager.body.step?.kind).toBe("list");
      expect((manager.body.step?.choices ?? []).map((choice) => choice.value)).toEqual([
        "pnpm",
        "npm",
        "bun",
      ]);
      expect(manager.body.step?.default).toBe("pnpm");

      const layout = await postStep({ ...base, packageManager: "pnpm" });
      expect(layout.body.step?.id).toBe("layer-layout");
      expect(layout.body.step?.kind).toBe("confirm");
      expect(layout.body.step?.default).toBe(true);

      const git = await postStep({ ...base, packageManager: "pnpm", layerLayout: true });
      expect(git.body.step?.id).toBe("git");
      expect(git.body.step?.kind).toBe("confirm");

      const skills = await postStep({
        ...base,
        packageManager: "pnpm",
        layerLayout: true,
        git: true,
      });
      expect(skills.body.step?.id).toBe("project-skills");

      const targets = await postStep({
        ...base,
        packageManager: "pnpm",
        layerLayout: true,
        git: true,
        projectSkills: true,
      });
      expect(targets.body.step?.id).toBe("project-skill-targets");
      expect(targets.body.step?.kind).toBe("checkbox");
      expect((targets.body.step?.choices ?? []).map((choice) => choice.value)).toEqual([
        "opencode",
        "pi",
        "gentle-shell",
      ]);

      const ready = await postStep({
        ...base,
        packageManager: "pnpm",
        layerLayout: true,
        git: true,
        projectSkills: true,
        projectSkillTargets: ["opencode"],
      });
      expect(ready.status).toBe(200);
      expect(ready.body.ready).toBe(true);
      expect(ready.body.step).toBeNull();
      expect(ready.body.plan).toContain("summary");

      const withoutSkills = await postStep({
        scope: "backend",
        template: "express",
        projectName: "api",
        packageManager: "npm",
        layerLayout: false,
        git: false,
        projectSkills: false,
      });
      expect(withoutSkills.body.ready).toBe(true);
      expect(withoutSkills.body.step).toBeNull();
      expect(withoutSkills.body.plan).not.toContain("project-skill-targets");
    } finally {
      await instance.close();
    }
  });

  test("rejects invalid answers with a Spanish 400 error", async () => {
    const { instance, postStep } = await startCreateStudio();
    try {
      for (const invalid of [
        { scope: "nope" },
        { scope: "frontend", template: "no-existe" },
        { scope: "frontend", template: "astro", projectName: "../escape" },
        { scope: "frontend", template: "astro", packageManager: "yarn" },
        { scope: "frontend", template: "astro", designSystem: "nope" },
        { scope: "frontend", template: "astro", projectSkillTargets: ["emacs"] },
        { scope: "frontend", template: "md3", dashboardApp: "nope" },
      ]) {
        const result = await postStep(invalid);
        expect(result.status).toBe(400);
        expect(typeof result.body.error).toBe("string");
        expect((result.body.error ?? "").length).toBeGreaterThan(0);
      }
      const missing = await fetch(`${instance.address.url}/api/projects/create/step`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(missing.status).toBe(400);
      expect(typeof ((await missing.json()) as { error: string }).error).toBe("string");
    } finally {
      await instance.close();
    }
  });

  test("creates a project from serialized answers with design system, skills and git", async () => {
    const { instance, configDir } = await startCreateStudio();
    const parentDir = await makeDir("fwinit-studio-flow-parent-");
    try {
      const response = await fetch(`${instance.address.url}/api/projects/create`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          parentDir,
          answers: {
            scope: "frontend",
            template: "astro",
            designSystem: "md3",
            designDashboard: "pos",
            projectName: "flow-project",
            packageManager: "pnpm",
            layerLayout: true,
            git: true,
            projectSkills: true,
            projectSkillTargets: ["opencode"],
          },
        }),
      });
      const body = (await response.json()) as {
        project: { id: string; name: string; path: string; fwinit: boolean };
      };
      expect(response.status).toBe(201);
      expect(body.project.path).toBe(join(parentDir, "flow-project"));
      expect(body.project.name).toBe("flow-project");
      expect(body.project.fwinit).toBe(true);
      const projectPath = body.project.path;
      expect(existsSync(join(projectPath, "frontend", "template.json"))).toBe(true);
      expect(existsSync(join(projectPath, "frontend", "package.json"))).toBe(true);
      expect(existsSync(join(projectPath, "template.json"))).toBe(false);
      expect(existsSync(join(projectPath, "design", "design-system", "md3", "index.html"))).toBe(
        true
      );
      expect(
        existsSync(
          join(projectPath, "design", "design-system", "md3", "dashboard", "pos", "index.html")
        )
      ).toBe(true);
      expect(existsSync(join(projectPath, "design-system"))).toBe(false);
      expect(
        existsSync(join(projectPath, ".opencode", "skills", "create-specs", "SKILL.md"))
      ).toBe(true);
      expect(existsSync(join(projectPath, ".pi"))).toBe(false);
      expect(existsSync(join(projectPath, ".gitignore"))).toBe(true);
      expect(existsSync(join(projectPath, ".git"))).toBe(true);

      const listed = (await (
        await fetch(`${instance.address.url}/api/projects`)
      ).json()) as { projects: Array<{ id: string }> };
      expect(listed.projects.map((entry) => entry.id)).toContain(body.project.id);

      const invalid = await fetch(`${instance.address.url}/api/projects/create`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          parentDir,
          answers: { scope: "frontend", template: "astro", projectName: "otro", packageManager: "yarn" },
        }),
      });
      expect(invalid.status).toBe(400);
      expect(typeof ((await invalid.json()) as { error: string }).error).toBe("string");
    } finally {
      await instance.close();
      expect(existsSync(join(configDir, "projects.json"))).toBe(true);
    }
  });
  test("accepts the wizard step-id answer keys and canonicalizes serialized answers", async () => {
    const { instance, postStep } = await startCreateStudio();
    try {
      const first = await postStep({ scope: "fullstack" });
      expect(first.body.step?.id).toBe("backend-template");
      const second = await postStep({
        scope: "fullstack",
        "backend-template": "express",
      });
      expect(second.body.answers.backendTemplate).toBe("express");
      expect(second.body.step?.id).toBe("frontend-template");
      const third = await postStep({
        ...second.body.answers,
        "frontend-template": "astro",
      });
      expect(third.body.step?.id).toBe("design-system");

      const single = await postStep({ scope: "frontend", "frontend-template": "astro" });
      expect(single.body.answers.template).toBe("astro");
      expect(single.body.step?.id).toBe("design-system");
      const withDesign = await postStep({
        ...single.body.answers,
        "design-system": "md3",
      });
      expect(withDesign.body.answers.designSystem).toBe("md3");
      expect(withDesign.body.step?.id).toBe("design-dashboard");
      const designOff = await postStep({
        ...withDesign.body.answers,
        "design-dashboard": "none",
      });
      expect(designOff.body.step?.id).toBe("project-name");
      const named = await postStep({
        ...designOff.body.answers,
        "project-name": "mi-app",
      });
      expect(named.body.answers.projectName).toBe("mi-app");
      expect(named.body.step?.id).toBe("package-manager");
    } finally {
      await instance.close();
    }
  });

});
