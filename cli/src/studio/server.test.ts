import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { createServer as createHttpServer, request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type {
  SkillFileContent,
  SkillFileList,
  SkillsReport,
  SpecFile,
  SpecsTree,
  StudioServer,
} from "./types.js";
import { startStudio } from "./server.js";


const AI_ENV_KEYS = [
  "FWINIT_AI_API_KEY",
  "FWINIT_AI_BASE_URL",
  "FWINIT_AI_MODEL",
  "OPENAI_API_KEY",
  "OPENAI_BASE_URL",
  "OPENAI_MODEL",
  "ANTHROPIC_API_KEY",
  "ANTHROPIC_MODEL",
] as const;
const originalAiEnv = new Map<string, string | undefined>(
  AI_ENV_KEYS.map((key) => [key, process.env[key]])
);

function setAiEnv(values: Partial<Record<(typeof AI_ENV_KEYS)[number], string>>): void {
  for (const key of AI_ENV_KEYS) delete process.env[key];
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) process.env[key] = value;
  }
}

function restoreAiEnv(): void {
  for (const key of AI_ENV_KEYS) {
    const original = originalAiEnv.get(key);
    if (original === undefined) delete process.env[key];
    else process.env[key] = original;
  }
}

afterEach(() => {
  restoreAiEnv();
});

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
  await mkdir(join(root, "design-system", "md3", "dashboard", "pos", "assets"), {
    recursive: true,
  });
  await mkdir(join(root, "design-system", "Foo"), { recursive: true });
  await writeFile(
    join(root, "design-system", "md3", "index.html"),
    "<!doctype html><html><head><title>Galería del proyecto</title></head><body>galería</body></html>",
    "utf8"
  );
  await writeFile(
    join(root, "design-system", "md3", "design.json"),
    JSON.stringify({ title: "MD3 del proyecto" }),
    "utf8"
  );
  await writeFile(
    join(root, "design-system", "md3", "dashboard", "pos", "index.html"),
    "<!doctype html><html><head><title>POS</title></head><body>punto de venta</body></html>",
    "utf8"
  );
  await writeFile(
    join(root, "design-system", "md3", "dashboard", "pos", "assets", "app.js"),
    "console.log('pos');",
    "utf8"
  );
  await writeFile(
    join(root, "design-system", "md3", "dashboard", "pos", "ventas.html"),
    "<!doctype html><html><body>ventas</body></html>",
    "utf8"
  );
  await writeFile(join(root, "design-system", "md3", "notes.md"), "# notas", "utf8");
  await writeFile(
    join(root, "design-system", "Foo", "index.html"),
    "<!doctype html><html><body>foo</body></html>",
    "utf8"
  );
  await mkdir(join(root, "design-system", "mi-cafe", "dashboard", "pos"), {
    recursive: true,
  });
  await mkdir(join(root, "design-system", "mi-cafe", "assets"), { recursive: true });
  await writeFile(
    join(root, "design-system", "mi-cafe", "index.html"),
    "<!doctype html><html><head><title>Mi Café · Galería de componentes</title></head><body>galería mi café</body></html>",
    "utf8"
  );
  await writeFile(
    join(root, "design-system", "mi-cafe", "design.json"),
    JSON.stringify({ title: "Mi Café", brief: "Sistema de diseño propio de Mi Café" }),
    "utf8"
  );
  await writeFile(
    join(root, "design-system", "mi-cafe", "dashboard", "pos", "index.html"),
    "<!doctype html><html><head><title>POS</title></head><body>punto de venta mi café</body></html>",
    "utf8"
  );
  await writeFile(
    join(root, "design-system", "mi-cafe", "assets", "app.js"),
    "console.log('cafe');",
    "utf8"
  );
  const outsideDesign = await makeDir("fwinit-studio-design-outside-");
  await writeFile(join(outsideDesign, "secret.txt"), "secreto del sistema", "utf8");
  await symlink(
    join(outsideDesign, "secret.txt"),
    join(root, "design-system", "md3", "escape.txt")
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
      galleryPath: "design-system/md3/index.html",
    });
    expect(projectReport.project.systems[0]?.dashboards).toEqual([
      {
        slug: "pos",
        label: "Punto de venta",
        path: "design-system/md3/dashboard/pos/index.html",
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
        expect(system.galleryPath).toBe("cajora-gallery/01-galeria-cajora.html");
      } else {
        expect(system.galleryPath).toContain(`material-web/design/${system.id}-gallery/`);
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
      galleryPath: "design-system/mi-cafe/index.html",
      dashboards: [
        {
          slug: "pos",
          label: "Punto de venta",
          path: "design-system/mi-cafe/dashboard/pos/index.html",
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

  async function startFakeOpenAi(
    reply: (
      payload: Record<string, unknown>,
      meta: {
        path: string;
        headers: Record<string, string | string[] | undefined>;
        method: string;
      }
    ) => { status: number; body: unknown }
  ): Promise<{
    url: string;
    close: () => Promise<void>;
    requests: Array<Record<string, unknown>>;
    paths: string[];
    headers: Array<Record<string, string | string[] | undefined>>;
  }> {
    const requests: Array<Record<string, unknown>> = [];
    const paths: string[] = [];
    const headers: Array<Record<string, string | string[] | undefined>> = [];
    const server = createHttpServer((request, response) => {
      let raw = "";
      request.on("data", (chunk) => {
        raw += chunk.toString();
      });
      request.on("end", () => {
        const payload = raw === "" ? {} : (JSON.parse(raw) as Record<string, unknown>);
        const path = request.url ?? "";
        const requestHeaders: Record<string, string | string[] | undefined> = {};
        for (const [key, value] of Object.entries(request.headers)) {
          if (value !== undefined) requestHeaders[key] = value;
        }
        requests.push(payload);
        paths.push(path);
        headers.push(requestHeaders);
        const result = reply(payload, {
          path,
          headers: requestHeaders,
          method: request.method ?? "",
        });
        response.writeHead(result.status, { "content-type": "application/json" });
        response.end(JSON.stringify(result.body));
      });
    });
    await new Promise<void>((resolveListen, rejectListen) => {
      server.once("error", rejectListen);
      server.listen(0, "127.0.0.1", () => resolveListen());
    });
    const address = server.address();
    const port = typeof address === "object" && address !== null ? address.port : 0;
    return {
      url: `http://127.0.0.1:${port}`,
      requests,
      paths,
      headers,
      close: () =>
        new Promise<void>((resolveClose) => {
          server.close(() => resolveClose());
          server.closeAllConnections?.();
        }),
    };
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
    const created = await writeJson("/api/designs", "POST", { name: "Confined Design" });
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
        body: JSON.stringify({ name: "Origen OK" }),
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

      const readOnlyWrite = await fetch(`${studio.address.url}/api/designs/ai`, {
        method: "GET",
      });
      expect(readOnlyWrite.status).toBe(405);
      expect(readOnlyWrite.headers.get("allow")).toBe("POST");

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

  test("answers design AI without configured keys with 503", async () => {
    setAiEnv({});
    const response = await writeJson("/api/designs/ai", "POST", {
      slug: "no-existe",
      prompt: "Hola",
    });
    const body = (await response.json()) as { error: string; code: string };
    expect(response.status).toBe(503);
    expect(body).toEqual({
      error:
        "Configurá el proveedor de IA en el panel IA del studio o definí OPENAI_API_KEY, ANTHROPIC_API_KEY o FWINIT_AI_API_KEY.",
      code: "ai_not_configured",
    });
  });

  test("calls the configured OpenAI-compatible provider and validates AI actions", async () => {
    const created = await writeJson("/api/designs", "POST", {
      name: "AI Design",
      designSystem: "md3",
    });
    const { slug } = (await created.json()) as { slug: string };
    const modelText = [
      "```json",
      JSON.stringify({
        message: "Agregué un título.",
        actions: [
          {
            type: "insert_block",
            parentId: null,
            index: 0,
            block: {
              id: "titulo",
              type: "heading",
              text: "Hola",
              style: { color: "var(--primary)" },
            },
          },
          { type: "accion-invalida", id: "x" },
          {
            type: "set_blocks",
            blocks: [{ id: "otro", type: "tipo-invalido" }],
          },
        ],
      }),
      "```",
    ].join("\n");
    const fake = await startFakeOpenAi(() => ({
      status: 200,
      body: { choices: [{ message: { role: "assistant", content: modelText } }] },
    }));
    try {
      setAiEnv({
        FWINIT_AI_API_KEY: "test-key",
        FWINIT_AI_BASE_URL: `${fake.url}/v1`,
        FWINIT_AI_MODEL: "fake-model",
      });
      const response = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Agregá un título",
        history: [{ role: "user", content: "Hola" }],
        selection: { id: "titulo" },
      });
      const body = (await response.json()) as {
        reply: string;
        actions: unknown[];
        provider: string;
      };
      expect(response.status).toBe(200);
      expect(body.reply).toBe("Agregué un título.");
      expect(body.provider).toBe("openai");
      expect(body.actions).toEqual([
        {
          type: "insert_block",
          parentId: null,
          index: 0,
          block: {
            id: "titulo",
            type: "heading",
            text: "Hola",
            style: { color: "var(--primary)" },
          },
        },
      ]);
      expect(fake.requests).toHaveLength(1);
      expect(fake.requests[0]?.model).toBe("fake-model");
      const messages = fake.requests[0]?.messages as Array<{ role: string; content: string }>;
      expect(messages[0]?.role).toBe("system");
      expect(messages[0]?.content).toContain("var(--primary)");
      expect(messages[0]?.content).toContain("titulo");
      expect(messages[0]?.content).toContain("AI Design");
    } finally {
      await fake.close();
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  test("keeps raw model text when AI output is not valid JSON", async () => {
    const created = await writeJson("/api/designs", "POST", { name: "AI Raw" });
    const { slug } = (await created.json()) as { slug: string };
    const fake = await startFakeOpenAi(() => ({
      status: 200,
      body: { choices: [{ message: { content: "respuesta en texto plano" } }] },
    }));
    try {
      setAiEnv({
        FWINIT_AI_API_KEY: "test-key",
        FWINIT_AI_BASE_URL: `${fake.url}/v1`,
      });
      const response = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Haceme algo",
      });
      const body = (await response.json()) as { reply: string; actions: unknown[]; provider: string };
      expect(response.status).toBe(200);
      expect(body).toEqual({
        reply: "respuesta en texto plano",
        actions: [],
        provider: "openai",
      });
    } finally {
      await fake.close();
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  test("maps AI provider failures to 502", async () => {
    const created = await writeJson("/api/designs", "POST", { name: "AI Fail" });
    const { slug } = (await created.json()) as { slug: string };
    const fake = await startFakeOpenAi(() => ({
      status: 500,
      body: { error: { message: "fallo" } },
    }));
    try {
      setAiEnv({
        FWINIT_AI_API_KEY: "test-key",
        FWINIT_AI_BASE_URL: `${fake.url}/v1`,
      });
      const response = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Haceme algo",
      });
      const body = (await response.json()) as { error: string; code: string };
      expect(response.status).toBe(502);
      expect(body.code).toBe("ai_provider_error");
      expect(body.error.length).toBeGreaterThan(0);
    } finally {
      await fake.close();
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  test("uses request AI config for a compatible provider without env vars", async () => {
    const created = await writeJson("/api/designs", "POST", {
      name: "AI Request Compatible",
    });
    const { slug } = (await created.json()) as { slug: string };
    const fake = await startFakeOpenAi(() => ({
      status: 200,
      body: {
        choices: [
          { message: { content: JSON.stringify({ message: "Listo", actions: [] }) } },
        ],
      },
    }));
    try {
      setAiEnv({});
      const response = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Hola",
        provider: "compatible",
        apiKey: "sk-test-compatible",
        model: "fake-model",
        baseUrl: `${fake.url}/v1`,
      });
      const text = await response.text();
      expect(response.status).toBe(200);
      expect(text).not.toContain("sk-test-compatible");
      expect(JSON.parse(text)).toEqual({
        reply: "Listo",
        actions: [],
        provider: "compatible",
      });
      expect(fake.paths).toEqual(["/v1/chat/completions"]);
      expect(fake.headers[0]?.authorization).toBe("Bearer sk-test-compatible");
      expect(fake.requests[0]?.model).toBe("fake-model");
    } finally {
      await fake.close();
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  test("uses openrouter preset defaults and model overrides with request config", async () => {
    const created = await writeJson("/api/designs", "POST", {
      name: "AI OpenRouter",
    });
    const { slug } = (await created.json()) as { slug: string };
    const fake = await startFakeOpenAi(() => ({
      status: 200,
      body: { choices: [{ message: { content: "ok" } }] },
    }));
    try {
      setAiEnv({});
      const first = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Hola",
        provider: "openrouter",
        apiKey: "sk-or-test",
        baseUrl: `${fake.url}/v1`,
      });
      const firstText = await first.text();
      expect(first.status).toBe(200);
      expect(firstText).not.toContain("sk-or-test");
      expect((JSON.parse(firstText) as { provider: string }).provider).toBe("openrouter");
      expect(fake.paths).toEqual(["/v1/chat/completions"]);
      expect(fake.requests[0]?.model).toBe("openai/gpt-4o-mini");
      expect(fake.headers[0]?.authorization).toBe("Bearer sk-or-test");
      expect(fake.headers[0]?.["http-referer"]).toBe("http://127.0.0.1");
      expect(fake.headers[0]?.["x-title"]).toBe("fwinit studio");

      const second = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Hola",
        provider: "openrouter",
        apiKey: "sk-or-test",
        model: "anthropic/claude-3.5-haiku",
        baseUrl: `${fake.url}/v1`,
      });
      expect(second.status).toBe(200);
      expect(fake.requests[1]?.model).toBe("anthropic/claude-3.5-haiku");
    } finally {
      await fake.close();
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  test("calls the anthropic request provider preset", async () => {
    const created = await writeJson("/api/designs", "POST", {
      name: "AI Request Anthropic",
    });
    const { slug } = (await created.json()) as { slug: string };
    const fake = await startFakeOpenAi(() => ({
      status: 200,
      body: {
        content: [
          {
            type: "text",
            text: JSON.stringify({ message: "Hola Anthropic", actions: [] }),
          },
        ],
      },
    }));
    try {
      setAiEnv({});
      const response = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Hola",
        provider: "anthropic",
        apiKey: "sk-ant-test",
        baseUrl: `${fake.url}/v1`,
      });
      const text = await response.text();
      expect(response.status).toBe(200);
      expect(text).not.toContain("sk-ant-test");
      expect(JSON.parse(text)).toEqual({
        reply: "Hola Anthropic",
        actions: [],
        provider: "anthropic",
      });
      expect(fake.paths).toEqual(["/v1/messages"]);
      expect(fake.headers[0]?.["x-api-key"]).toBe("sk-ant-test");
      expect(fake.headers[0]?.["anthropic-version"]).toBe("2023-06-01");
      expect(fake.requests[0]?.model).toBe("claude-3-5-haiku-latest");
    } finally {
      await fake.close();
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  test("rejects invalid AI request config with 400 and no key echo", async () => {
    const created = await writeJson("/api/designs", "POST", {
      name: "AI Invalid Config",
    });
    const { slug } = (await created.json()) as { slug: string };
    const before = await (
      await fetch(`${studio.address.url}/api/designs/file?slug=${slug}&path=design.json`)
    ).text();
    const fake = await startFakeOpenAi(() => ({
      status: 200,
      body: { choices: [{ message: { content: "no debería llamarse" } }] },
    }));
    const oversizedKey = "SECRETKEY".repeat(500);
    const oversizedModel = "MODELO".repeat(700);
    const oversizedBaseUrl = `${fake.url}/v1/${'p'.repeat(4097)}`;
    const cases: Array<{ label: string; payload: Record<string, unknown> }> = [
      {
        label: "compatible sin baseUrl",
        payload: { slug, prompt: "Hola", provider: "compatible", apiKey: "sk-val", model: "m" },
      },
      {
        label: "compatible sin model",
        payload: {
          slug,
          prompt: "Hola",
          provider: "compatible",
          apiKey: "sk-val",
          baseUrl: `${fake.url}/v1`,
        },
      },
      {
        label: "baseUrl con protocolo inválido",
        payload: {
          slug,
          prompt: "Hola",
          provider: "compatible",
          apiKey: "sk-val",
          model: "m",
          baseUrl: "ftp://127.0.0.1/v1",
        },
      },
      {
        label: "baseUrl no URL",
        payload: {
          slug,
          prompt: "Hola",
          provider: "compatible",
          apiKey: "sk-val",
          model: "m",
          baseUrl: "no-es-url",
        },
      },
      {
        label: "provider desconocido",
        payload: {
          slug,
          prompt: "Hola",
          provider: "otro",
          apiKey: "sk-val",
          model: "m",
          baseUrl: `${fake.url}/v1`,
        },
      },
      {
        label: "provider no string",
        payload: { slug, prompt: "Hola", provider: 5, apiKey: "sk-val" },
      },
      {
        label: "apiKey no string",
        payload: { slug, prompt: "Hola", provider: "openai", apiKey: 123 },
      },
      {
        label: "model no string",
        payload: { slug, prompt: "Hola", provider: "openai", apiKey: "sk-val", model: 42 },
      },
      {
        label: "baseUrl no string",
        payload: { slug, prompt: "Hola", provider: "openai", apiKey: "sk-val", baseUrl: 7 },
      },
      {
        label: "apiKey gigante",
        payload: {
          slug,
          prompt: "Hola",
          provider: "openai",
          apiKey: oversizedKey,
          baseUrl: `${fake.url}/v1`,
        },
      },
      {
        label: "model gigante",
        payload: {
          slug,
          prompt: "Hola",
          provider: "openai",
          apiKey: "sk-val",
          model: oversizedModel,
          baseUrl: `${fake.url}/v1`,
        },
      },
      {
        label: "baseUrl gigante",
        payload: {
          slug,
          prompt: "Hola",
          provider: "openai",
          apiKey: "sk-val",
          baseUrl: oversizedBaseUrl,
        },
      },
    ];
    try {
      setAiEnv({});
      for (const entry of cases) {
        const response = await writeJson("/api/designs/ai", "POST", entry.payload);
        const text = await response.text();
        expect(response.status, entry.label).toBe(400);
        const body = JSON.parse(text) as { error: string; code: string };
        expect(body.code, entry.label).toBe("ai_config_invalid");
        expect(body.error.length, entry.label).toBeGreaterThan(0);
        expect(text, entry.label).not.toContain("sk-val");
        expect(text, entry.label).not.toContain("SECRETKEY");
      }
      expect(fake.requests).toHaveLength(0);
      const after = await (
        await fetch(`${studio.address.url}/api/designs/file?slug=${slug}&path=design.json`)
      ).text();
      expect(after).toBe(before);
    } finally {
      await fake.close();
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  test("prefers request AI config over environment variables and defaults to openai", async () => {
    const created = await writeJson("/api/designs", "POST", {
      name: "AI Request Precedence",
    });
    const { slug } = (await created.json()) as { slug: string };
    const envFake = await startFakeOpenAi(() => ({
      status: 200,
      body: { choices: [{ message: { content: "desde env" } }] },
    }));
    const requestFake = await startFakeOpenAi(() => ({
      status: 200,
      body: { choices: [{ message: { content: "desde request" } }] },
    }));
    try {
      setAiEnv({
        FWINIT_AI_API_KEY: "sk-env-key",
        FWINIT_AI_BASE_URL: `${envFake.url}/v1`,
        FWINIT_AI_MODEL: "env-model",
      });
      const response = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Hola",
        apiKey: "sk-request-key",
        model: "request-model",
        baseUrl: `${requestFake.url}/v1`,
      });
      const text = await response.text();
      expect(response.status).toBe(200);
      expect(text).not.toContain("sk-request-key");
      expect(text).not.toContain("sk-env-key");
      expect(JSON.parse(text)).toEqual({
        reply: "desde request",
        actions: [],
        provider: "openai",
      });
      expect(envFake.requests).toHaveLength(0);
      expect(requestFake.requests).toHaveLength(1);
      expect(requestFake.requests[0]?.model).toBe("request-model");
      expect(requestFake.headers[0]?.authorization).toBe("Bearer sk-request-key");

      const defaultModel = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Hola",
        apiKey: "sk-request-key",
        baseUrl: `${requestFake.url}/v1`,
      });
      expect(defaultModel.status).toBe(200);
      expect(requestFake.requests[1]?.model).toBe("gpt-4o-mini");
      expect(envFake.requests).toHaveLength(0);
    } finally {
      await envFake.close();
      await requestFake.close();
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  test("falls back to env AI config when the request has no apiKey", async () => {
    const created = await writeJson("/api/designs", "POST", {
      name: "AI Env Fallback",
    });
    const { slug } = (await created.json()) as { slug: string };
    const envFake = await startFakeOpenAi(() => ({
      status: 200,
      body: { choices: [{ message: { content: "desde env" } }] },
    }));
    try {
      setAiEnv({
        FWINIT_AI_API_KEY: "sk-env-fallback",
        FWINIT_AI_BASE_URL: `${envFake.url}/v1`,
        FWINIT_AI_MODEL: "env-model",
      });
      const response = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Hola",
        provider: "compatible",
        apiKey: "   ",
        model: "ignored-model",
        baseUrl: "http://127.0.0.1:9/v1",
      });
      const text = await response.text();
      expect(response.status).toBe(200);
      expect(text).not.toContain("sk-env-fallback");
      expect(JSON.parse(text)).toEqual({
        reply: "desde env",
        actions: [],
        provider: "openai",
      });
      expect(envFake.paths).toEqual(["/v1/chat/completions"]);
      expect(envFake.requests[0]?.model).toBe("env-model");
      expect(envFake.headers[0]?.authorization).toBe("Bearer sk-env-fallback");
    } finally {
      await envFake.close();
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  test("maps request AI provider failures to 502 without echoing the key", async () => {
    const created = await writeJson("/api/designs", "POST", {
      name: "AI Request Failure",
    });
    const { slug } = (await created.json()) as { slug: string };
    const fake = await startFakeOpenAi(() => ({
      status: 401,
      body: { error: { message: "bad key sk-error-secret" } },
    }));
    try {
      setAiEnv({});
      const response = await writeJson("/api/designs/ai", "POST", {
        slug,
        prompt: "Hola",
        provider: "compatible",
        apiKey: "sk-error-secret",
        model: "fake-model",
        baseUrl: `${fake.url}/v1`,
      });
      const text = await response.text();
      expect(response.status).toBe(502);
      expect(text).not.toContain("sk-error-secret");
      const body = JSON.parse(text) as { error: string; code: string };
      expect(body.code).toBe("ai_provider_error");
      expect(body.error).toContain("401");
    } finally {
      await fake.close();
      await writeJson(`/api/designs?slug=${slug}`, "DELETE");
    }
  });

  /** Petición cruda: `fetch` normaliza rutas y no deja falsificar `Host`. */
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
