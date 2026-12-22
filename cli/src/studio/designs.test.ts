/** Storage, confinement and asset rules for the studio design editor. */
import { afterEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DesignError,
  createDesign,
  deleteDesign,
  deleteDesignAsset,
  duplicateDesign,
  isValidDesignSlug,
  listDesigns,
  readDesignAsset,
  readDesignFile,
  readDesignPreviewFile,
  slugifyDesignName,
  uploadDesignAsset,
  writeDesignFile,
} from "./designs.js";

const cleaned: string[] = [];

async function makeRoot(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "fwinit-designs-"));
  cleaned.push(dir);
  return dir;
}

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
const GIF = new TextEncoder().encode("GIF89a");

function base64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}

afterEach(async () => {
  await Promise.all(cleaned.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("design slugs", () => {
  test("builds kebab slugs from names and validates the contract pattern", () => {
    expect(slugifyDesignName("Mi Diseño Ñandú 2025!")).toBe("mi-diseno-nandu-2025");
    expect(slugifyDesignName("  ---  ")).toBe("diseno");
    expect(slugifyDesignName("a".repeat(80)).length).toBe(40);
    expect(isValidDesignSlug("mi-diseno-2025")).toBe(true);
    expect(isValidDesignSlug("Mi-Diseno")).toBe(false);
    expect(isValidDesignSlug("mi_diseno")).toBe(false);
    expect(isValidDesignSlug("../diseno")).toBe(false);
    expect(isValidDesignSlug("a".repeat(41))).toBe(false);
  });

  test("creates unique slugs with numeric suffixes", async () => {
    const root = await makeRoot();
    const first = await createDesign(root, { name: "Landing Page" });
    const second = await createDesign(root, { name: "Landing Page" });
    const third = await createDesign(root, { name: "Landing Page" });
    expect(first.slug).toBe("landing-page");
    expect(second.slug).toBe("landing-page-2");
    expect(third.slug).toBe("landing-page-3");
  });
});

describe("design lifecycle", () => {
  test("creates default scaffold files and lists designs by updatedAt desc", async () => {
    const root = await makeRoot();
    const created = await createDesign(root, { name: "Mi Landing", designSystem: "md3" });
    expect(created).toMatchObject({
      slug: "mi-landing",
      name: "Mi Landing",
      designSystem: "md3",
    });
    expect(created.createdAt).toBeString();
    expect(created.updatedAt).toBeString();

    const dir = join(root, "design", "mi-landing");
    const meta = JSON.parse(await readFile(join(dir, "design.json"), "utf8")) as {
      name: string;
      designSystem: string | null;
      createdAt: string;
      updatedAt: string;
      blocks: unknown[];
    };
    expect(meta.name).toBe("Mi Landing");
    expect(meta.designSystem).toBe("md3");
    expect(meta.blocks).toEqual([]);
    expect(meta.createdAt).toBe(created.createdAt);
    expect(meta.updatedAt).toBe(created.updatedAt);

    const html = await readFile(join(dir, "index.html"), "utf8");
    expect(html).toContain("<!doctype html>");
    expect(html).toContain('name="viewport"');
    expect(html).toContain('href="styles.css"');
    expect(html).toContain('data-fw-design="md3"');
    expect(html).toContain('id="page"');
    const css = await readFile(join(dir, "styles.css"), "utf8");
    expect(css.length).toBeGreaterThan(0);

    const other = await createDesign(root, { name: "Otro" });
    const list = await listDesigns(root);
    expect(list.map((entry) => entry.slug)).toContain("mi-landing");
    expect(list.map((entry) => entry.slug)).toContain(other.slug);
    const byDate = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    expect(list.map((entry) => entry.slug)).toEqual(byDate.map((entry) => entry.slug));
  });

  test("reads and writes the allowed files, updating design.json updatedAt", async () => {
    const root = await makeRoot();
    const created = await createDesign(root, { name: "Landing", designSystem: null });

    const original = await readDesignFile(root, created.slug, "design.json");
    expect(original.path).toBe("design.json");
    expect(original.updatedAt).toBe(created.updatedAt);

    const htmlContent = "<!doctype html><html><body>hola</body></html>";
    const writtenHtml = await writeDesignFile(root, created.slug, "index.html", htmlContent);
    expect(writtenHtml.ok).toBe(true);
    expect(writtenHtml.bytes).toBe(Buffer.byteLength(htmlContent));
    expect(writtenHtml.updatedAt >= created.updatedAt).toBe(true);
    const readHtml = await readDesignFile(root, created.slug, "index.html");
    expect(readHtml.content).toBe(htmlContent);

    const nextDesign = JSON.stringify({
      name: "Landing",
      designSystem: "hig",
      createdAt: created.createdAt,
      updatedAt: "1999-01-01T00:00:00.000Z",
      blocks: [{ id: "b1", type: "heading", text: "Hola", style: { color: "var(--tint)" } }],
    });
    const writtenJson = await writeDesignFile(root, created.slug, "design.json", nextDesign);
    expect(writtenJson.updatedAt).not.toBe("1999-01-01T00:00:00.000Z");
    const readJson = await readDesignFile(root, created.slug, "design.json");
    const parsed = JSON.parse(readJson.content) as {
      updatedAt: string;
      blocks: Array<{ id: string; type: string; text?: string; style?: Record<string, string> }>;
    };
    expect(readJson.updatedAt).toBe(writtenJson.updatedAt);
    expect(parsed.updatedAt).toBe(writtenJson.updatedAt);
    expect(parsed.blocks).toEqual([
      { id: "b1", type: "heading", text: "Hola", style: { color: "var(--tint)" } },
    ]);

    for (const invalid of ["no json", "{}", '{"name":"x","blocks":{}}', '{"name":1,"blocks":[]}']) {
      await expect(writeDesignFile(root, created.slug, "design.json", invalid)).rejects.toMatchObject({
        name: "DesignError",
        code: "invalid",
      });
    }

    const withScreens = JSON.stringify({
      name: "Landing",
      designSystem: "hig",
      blocks: [{ id: "b1", type: "heading", text: "Hola" }],
      activeScreenId: "login",
      screens: [
        { id: "inicio", name: "Inicio", group: "Acceso", blocks: [{ id: "b1", type: "heading", text: "Hola" }] },
        { id: "login", name: "Iniciar sesión", group: "Acceso", blocks: [] },
      ],
    });
    await writeDesignFile(root, created.slug, "design.json", withScreens);
    const storedScreens = JSON.parse(
      (await readDesignFile(root, created.slug, "design.json")).content
    ) as { screens: Array<{ id: string; name: string; group?: string }>; activeScreenId: string };
    expect(storedScreens.screens.map((screen) => screen.id)).toEqual(["inicio", "login"]);
    expect(storedScreens.screens[0]?.group).toBe("Acceso");
    expect(storedScreens.activeScreenId).toBe("login");
    await expect(
      writeDesignFile(
        root,
        created.slug,
        "design.json",
        JSON.stringify({ name: "Landing", blocks: [], screens: "nope" })
      )
    ).rejects.toMatchObject({ name: "DesignError", code: "invalid" });

    await expect(
      writeDesignFile(root, created.slug, "design.json", "x".repeat(2 * 1024 * 1024 + 1))
    ).rejects.toMatchObject({ code: "too_large" });
  });

  test("rejects path escapes, absolute paths, wrong extensions and symlink escapes", async () => {
    const root = await makeRoot();
    const created = await createDesign(root, { name: "Seguro" });
    const outside = await makeRoot();
    await writeFile(join(outside, "secret.txt"), "secreto", "utf8");

    await expect(readDesignFile(root, created.slug, "../secret.txt")).rejects.toMatchObject({
      code: "outside",
    });
    await expect(readDesignFile(root, created.slug, "/etc/passwd")).rejects.toMatchObject({
      code: "invalid",
    });
    await expect(readDesignFile(root, created.slug, "assets/logo.png")).rejects.toMatchObject({
      code: "unsupported",
    });
    await expect(writeDesignFile(root, created.slug, "styles.css", "x")).resolves.toMatchObject({
      ok: true,
    });
    await expect(writeDesignFile(root, created.slug, "notes.md", "x")).rejects.toMatchObject({
      code: "unsupported",
    });
    await expect(writeDesignFile(root, created.slug, "../escape.css", "x")).rejects.toMatchObject({
      code: "outside",
    });
    await expect(deleteDesign(root, "../seguro")).rejects.toMatchObject({
      code: "invalid",
    });

    const designDir = join(root, "design", created.slug);
    await rm(join(designDir, "styles.css"));
    await symlink(join(outside, "secret.txt"), join(designDir, "styles.css"));
    await expect(readDesignFile(root, created.slug, "styles.css")).rejects.toMatchObject({
      code: "outside",
    });
    await expect(writeDesignFile(root, created.slug, "styles.css", "mal")).rejects.toMatchObject({
      code: "outside",
    });
    expect(await readFile(join(outside, "secret.txt"), "utf8")).toBe("secreto");

    const error = new DesignError("missing", "x", "no existe");
    expect(error.code).toBe("missing");
  });

  test("duplicates a design with its files and assets and deletes confined", async () => {
    const root = await makeRoot();
    const created = await createDesign(root, { name: "Original", designSystem: "md3" });
    await writeDesignFile(root, created.slug, "index.html", "<!doctype html><h1>Original</h1>");
    await uploadDesignAsset(root, {
      slug: created.slug,
      name: "logo.png",
      mime: "image/png",
      dataBase64: base64(PNG),
    });

    const copy = await duplicateDesign(root, { slug: created.slug, name: "Copia" });
    expect(copy.slug).toBe("copia");
    expect(copy.name).toBe("Copia");
    expect(copy.designSystem).toBe("md3");
    expect(
      await readFile(join(root, "design", copy.slug, "index.html"), "utf8")
    ).toContain("<h1>Original</h1>");
    const copiedMeta = JSON.parse(
      await readFile(join(root, "design", copy.slug, "design.json"), "utf8")
    ) as { name: string };
    expect(copiedMeta.name).toBe("Copia");
    const copiedAsset = await readDesignAsset(root, copy.slug, "assets/logo.png");
    expect(Array.from(copiedAsset.data)).toEqual(Array.from(PNG));
    expect(copiedAsset.contentType).toBe("image/png");

    const defaultCopy = await duplicateDesign(root, { slug: created.slug });
    expect(defaultCopy.slug).toContain("original");
    expect(defaultCopy.name).toContain("Original");

    await deleteDesign(root, copy.slug);
    await expect(stat(join(root, "design", copy.slug))).rejects.toThrow();
    expect((await listDesigns(root)).map((entry) => entry.slug)).not.toContain(copy.slug);
    await expect(deleteDesign(root, copy.slug)).rejects.toMatchObject({ code: "missing" });
    await expect(deleteDesign(root, "no-existe")).rejects.toMatchObject({ code: "missing" });
  });
});

describe("design assets", () => {
  test("accepts valid png, jpeg, webp and gif magic bytes", async () => {
    const root = await makeRoot();
    const created = await createDesign(root, { name: "Assets" });
    for (const [name, mime, bytes, ext] of [
      ["Foto PNG.PNG", "image/png", PNG, ".png"],
      ["retrato.jpg", "image/jpeg", JPEG, ".jpg"],
      ["banner.webp", "image/webp", WEBP, ".webp"],
      ["anim.gif", "image/gif", GIF, ".gif"],
    ] as const) {
      const uploaded = await uploadDesignAsset(root, {
        slug: created.slug,
        name,
        mime,
        dataBase64: base64(bytes),
      });
      expect(uploaded.path.startsWith("assets/")).toBe(true);
      expect(uploaded.path.endsWith(ext)).toBe(true);
      expect(uploaded.path.includes("..")).toBe(false);
      const parsed = new URL(uploaded.url, "http://127.0.0.1");
      expect(parsed.pathname).toBe("/api/designs/asset");
      expect(parsed.searchParams.get("slug")).toBe(created.slug);
      expect(parsed.searchParams.get("path")).toBe(uploaded.path);
      const asset = await readDesignAsset(root, created.slug, uploaded.path);
      expect(asset.contentType).toBe(mime);
      expect(Array.from(asset.data)).toEqual(Array.from(bytes));
    }
  });

  test("rejects fake mimes, unsupported types, traversal and oversize assets", async () => {
    const root = await makeRoot();
    const created = await createDesign(root, { name: "Assets" });
    await expect(
      uploadDesignAsset(root, {
        slug: created.slug,
        name: "falso.png",
        mime: "image/png",
        dataBase64: base64(JPEG),
      })
    ).rejects.toMatchObject({ code: "invalid" });
    await expect(
      uploadDesignAsset(root, {
        slug: created.slug,
        name: "vector.svg",
        mime: "image/svg+xml",
        dataBase64: base64(new TextEncoder().encode("<svg></svg>")),
      })
    ).rejects.toMatchObject({ code: "unsupported" });
    await expect(
      uploadDesignAsset(root, {
        slug: created.slug,
        name: "enorme.png",
        mime: "image/png",
        dataBase64: base64(new Uint8Array(5 * 1024 * 1024 + 10)),
      })
    ).rejects.toMatchObject({ code: "too_large" });
    await expect(
      uploadDesignAsset(root, {
        slug: created.slug,
        name: "roto.png",
        mime: "image/png",
        dataBase64: "no es base64",
      })
    ).rejects.toMatchObject({ code: "invalid" });
    await expect(
      readDesignAsset(root, created.slug, "design.json")
    ).rejects.toMatchObject({ code: "invalid" });
    await expect(
      readDesignAsset(root, created.slug, "assets/../design.json")
    ).rejects.toMatchObject({ code: "outside" });
    await expect(deleteDesignAsset(root, created.slug, "../design.json")).rejects.toMatchObject({
      code: "outside",
    });
  });

  test("sanitizes names, makes conflicts unique, reads bytes and deletes", async () => {
    const root = await makeRoot();
    const created = await createDesign(root, { name: "Nombres" });
    const first = await uploadDesignAsset(root, {
      slug: created.slug,
      name: "../../Mi Foto (1).PNG",
      mime: "image/png",
      dataBase64: base64(PNG),
    });
    expect(first.path).toBe("assets/mi-foto-1.png");
    const second = await uploadDesignAsset(root, {
      slug: created.slug,
      name: "../../Mi Foto (1).PNG",
      mime: "image/png",
      dataBase64: base64(PNG),
    });
    expect(second.path).toBe("assets/mi-foto-1-2.png");
    expect(second.path).not.toBe(first.path);

    const preview = await readDesignPreviewFile(root, created.slug, first.path);
    expect(preview.contentType).toBe("image/png");
    expect(preview.html).toBe(false);
    expect(Array.from(preview.data)).toEqual(Array.from(PNG));

    await deleteDesignAsset(root, created.slug, first.path);
    await expect(readDesignAsset(root, created.slug, first.path)).rejects.toMatchObject({
      code: "missing",
    });
    await expect(deleteDesignAsset(root, created.slug, first.path)).rejects.toMatchObject({
      code: "missing",
    });
  });
});

describe("design preview files", () => {
  test("serves scaffold and asset files with content types and confines paths", async () => {
    const root = await makeRoot();
    const created = await createDesign(root, { name: "Preview" });
    const html = await readDesignPreviewFile(root, created.slug, "index.html");
    expect(html.contentType).toBe("text/html; charset=utf-8");
    expect(html.html).toBe(true);
    expect(Buffer.from(html.data).toString("utf8")).toContain('id="page"');
    const css = await readDesignPreviewFile(root, created.slug, "styles.css");
    expect(css.contentType).toBe("text/css; charset=utf-8");
    expect(css.html).toBe(false);
    const json = await readDesignPreviewFile(root, created.slug, "design.json");
    expect(json.contentType).toBe("application/json; charset=utf-8");

    const outside = await makeRoot();
    await mkdir(join(root, "design", created.slug, "assets"), { recursive: true });
    await writeFile(join(outside, "secret.png"), PNG);
    await symlink(join(outside, "secret.png"), join(root, "design", created.slug, "assets", "escape.png"));

    await expect(
      readDesignPreviewFile(root, created.slug, "../secret.png")
    ).rejects.toMatchObject({ code: "outside" });
    await expect(
      readDesignPreviewFile(root, created.slug, "assets/escape.png")
    ).rejects.toMatchObject({ code: "outside" });
    await writeFile(join(root, "design", created.slug, "notes.md"), "# notas", "utf8");
    await expect(
      readDesignPreviewFile(root, created.slug, "notes.md")
    ).rejects.toMatchObject({ code: "unsupported" });
  });
});
