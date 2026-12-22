/** Contract of the pure design-model helpers: blocks, AI actions, canvas/export CSS and HTML generation. */
import { describe, expect, test } from "bun:test";
import {
  applyDesignAiActions,
  assetPathFromDesignSrc,
  buildDesignJson,
  cloneDesignBlocks,
  createDesignBlock,
  deleteDesignBlock,
  designAssetApiUrl,
  designSystemCssVars,
  duplicateDesignBlock,
  findDesignBlock,
  generateCanvasCss,
  generateDesignBlockId,
  generateDesignExportCss,
  generateDesignHtml,
  insertDesignBlock,
  isContainerBlock,
  moveDesignBlock,
  parseDesignJson,
  renderDesignBlockHtml,
  updateDesignBlock,
  type DesignBlock,
  type DesignSystemInfo,
} from "./design-model.js";

const system: DesignSystemInfo = {
  id: "md3",
  name: "Material Design 3",
  palette: [
    { token: "--primary", hex: "#6750A4" },
    { token: "--surface", hex: "#FEF7FF" },
    { token: "tint", hex: "#007AFF" },
  ],
  fontFamily: 'system-ui, "Segoe UI", sans-serif',
};

describe("design blocks model", () => {
  test("creates every block type with a generated id, defaults and container children", () => {
    const types = ["section", "container", "heading", "text", "button", "input", "card", "image", "divider"] as const;
    for (const type of types) {
      const block = createDesignBlock(type, "blk-1");
      expect(block.id).toBe("blk-1");
      expect(block.type).toBe(type);
      expect(block.style).toBeTruthy();
      if (isContainerBlock(type)) {
        expect(Array.isArray(block.children)).toBe(true);
      } else {
        expect(block.children).toBeUndefined();
      }
    }
    expect(createDesignBlock("heading", "h").text).toBeTruthy();
    expect(createDesignBlock("button", "b").text).toBeTruthy();
    expect(createDesignBlock("image", "i").alt).toBeTruthy();
    expect(createDesignBlock("heading", "h").style?.["font-size"]).toBeTruthy();
  });

  test("generates sequential ids from existing blocks without collisions", () => {
    const blocks: DesignBlock[] = [
      { id: "blk-1", type: "section", children: [{ id: "blk-4", type: "text", text: "x" }] },
      { id: "custom", type: "heading", text: "Título" },
    ];
    expect(generateDesignBlockId(blocks)).toBe("blk-5");
  });

  test("inserts into the selected container or at the root end", () => {
    const section = createDesignBlock("section", "blk-1");
    const text = createDesignBlock("text", "blk-2");
    const blocks: DesignBlock[] = [section];
    insertDesignBlock(blocks, text, "blk-1");
    expect(findDesignBlock(blocks, "blk-2")).toBeTruthy();
    expect(section.children?.length).toBe(1);

    const button = createDesignBlock("button", "blk-3");
    insertDesignBlock(blocks, button, "blk-2");
    expect(blocks[blocks.length - 1].id).toBe("blk-3");
  });

  test("updates text, alt, src and merges style patches", () => {
    const blocks: DesignBlock[] = [createDesignBlock("heading", "blk-1")];
    updateDesignBlock(blocks, "blk-1", { text: "Hola", style: { color: "var(--primary)" } });
    updateDesignBlock(blocks, "blk-1", { style: { padding: "16px" } });
    const block = findDesignBlock(blocks, "blk-1");
    expect(block?.text).toBe("Hola");
    expect(block?.style?.color).toBe("var(--primary)");
    expect(block?.style?.padding).toBe("16px");
  });

  test("moves, duplicates with fresh ids, and deletes blocks", () => {
    const blocks: DesignBlock[] = [
      createDesignBlock("section", "blk-1"),
      createDesignBlock("text", "blk-2"),
    ];
    blocks[0].children = [createDesignBlock("heading", "blk-3")];
    expect(moveDesignBlock(blocks, "blk-1", 1)).toBe(true);
    expect(blocks.map((block) => block.id)).toEqual(["blk-2", "blk-1"]);
    expect(moveDesignBlock(blocks, "blk-2", -1)).toBe(false);

    const copy = duplicateDesignBlock(blocks, "blk-1");
    expect(copy).toBeTruthy();
    expect(copy?.id).not.toBe("blk-1");
    expect(copy?.children?.[0].id).not.toBe("blk-3");
    expect(blocks.length).toBe(3);

    const removed = deleteDesignBlock(blocks, "blk-2");
    expect(removed?.id).toBe("blk-2");
    expect(findDesignBlock(blocks, "blk-2")).toBeNull();
  });

  test("cloneDesignBlocks produces an independent copy", () => {
    const blocks: DesignBlock[] = [{ id: "blk-1", type: "section", children: [{ id: "blk-2", type: "text", text: "a" }] }];
    const copy = cloneDesignBlocks(blocks);
    copy[0].children![0].text = "b";
    expect(blocks[0].children![0].text).toBe("a");
  });
});

describe("design AI actions", () => {
  test("applies set_blocks, insert_block, update_block and delete_block", () => {
    const base: DesignBlock[] = [createDesignBlock("section", "blk-1")];
    let blocks = applyDesignAiActions(base, [
      { type: "set_blocks", blocks: [createDesignBlock("heading", "blk-2")] },
    ]);
    expect(blocks.map((block) => block.id)).toEqual(["blk-2"]);

    blocks = applyDesignAiActions(blocks, [
      { type: "insert_block", parentId: null, index: 0, block: createDesignBlock("text", "blk-3") },
      { type: "update_block", id: "blk-2", patch: { text: "Nuevo", style: { color: "var(--primary)" } } },
      { type: "delete_block", id: "blk-3" },
    ]);
    expect(blocks.map((block) => block.id)).toEqual(["blk-2"]);
    expect(blocks[0].text).toBe("Nuevo");
    expect(blocks[0].style?.color).toBe("var(--primary)");
  });

  test("insert_block into a container and unknown actions stay safe", () => {
    const section = createDesignBlock("section", "blk-1");
    const blocks = applyDesignAiActions([section], [
      { type: "insert_block", parentId: "blk-1", block: createDesignBlock("button", "blk-2") },
      { type: "delete_block", id: "missing" },
      { type: "unknown" } as never,
    ]);
    expect(findDesignBlock(blocks, "blk-2")?.type).toBe("button");
    expect(blocks[0].children?.length).toBe(1);
  });
});

describe("design tokens and CSS generation", () => {
  test("normalizes palette tokens and exposes the font variable", () => {
    const vars = designSystemCssVars(system);
    expect(vars["--primary"]).toBe("#6750A4");
    expect(vars["--surface"]).toBe("#FEF7FF");
    expect(vars["--tint"]).toBe("#007AFF");
    expect(vars["--fw-font"]).toContain("system-ui");
    expect(designSystemCssVars(null)["--fw-font"]).toContain("system-ui");
  });

  test("canvas CSS scopes every variable and block rule under .fw-canvas-scope", () => {
    const blocks: DesignBlock[] = [
      { id: "blk-1", type: "section", children: [{ id: "blk-2", type: "text", text: "Hola", style: { color: "var(--primary)", padding: "16px" } }] },
    ];
    const css = generateCanvasCss(system, blocks);
    expect(css).toContain(".fw-canvas-scope {");
    expect(css).toContain("--primary: #6750A4;");
    expect(css).toContain("--fw-font:");
    expect(css).toContain('.fw-canvas-scope [data-fw-id="blk-2"]');
    expect(css).toContain("color: var(--primary);");
    expect(css).toContain("padding: 16px;");
    expect(css).toContain(".fw-canvas-scope *,");
    expect(css).not.toContain(":root {");
    expect(css.indexOf(".fw-canvas-scope {")).toBe(0);
    expect(css.slice(0, css.indexOf("}")).indexOf("--primary: #6750A4;")).toBeGreaterThan(-1);
    expect(css).not.toMatch(/\n--[a-z0-9-]+:/);
  });

  test("export CSS uses root variables, base styles and per-block rules", () => {
    const blocks: DesignBlock[] = [
      { id: "blk-1", type: "section", children: [{ id: "blk-2", type: "heading", text: "Hola", style: { "font-size": "32px" } }] },
    ];
    const css = generateDesignExportCss(system, blocks);
    expect(css).toContain(":root {");
    expect(css).toContain("--primary: #6750A4;");
    expect(css).toContain("--fw-font:");
    expect(css).toContain('[data-fw-id="blk-2"]');
    expect(css).toContain("font-size: 32px;");
    expect(css).toContain(".fw-section");
  });

  test("sanitizes unsafe style declarations", () => {
    const blocks: DesignBlock[] = [
      { id: "blk-1", type: "text", text: "x", style: { color: "red; } body { display: none", padding: "8px", "bad prop": "1px" } },
    ];
    const css = generateDesignExportCss(system, blocks);
    expect(css).toContain("padding: 8px;");
    expect(css).not.toContain("body { display: none");
    expect(css).not.toContain("bad prop");
  });
});

describe("design HTML export and asset paths", () => {
  test("converts asset API urls to relative assets paths and keeps plain urls", () => {
    const api = designAssetApiUrl("mi-landing", "assets/hero.png");
    expect(api).toBe("/api/designs/asset?slug=mi-landing&path=assets%2Fhero.png");
    expect(assetPathFromDesignSrc(api)).toBe("assets/hero.png");
    expect(assetPathFromDesignSrc("assets/hero.png")).toBe("assets/hero.png");
    expect(assetPathFromDesignSrc("https://example.com/a.png")).toBeNull();
    expect(assetPathFromDesignSrc(undefined)).toBeNull();
  });

  test("renders semantic markup with classes, data-fw-id, escaped text and relative image src", () => {
    const api = designAssetApiUrl("mi-landing", "assets/hero.png");
    const block: DesignBlock = {
      id: "blk-1",
      type: "section",
      children: [
        { id: "blk-2", type: "heading", text: "Hola <script>alert(1)</script>" },
        { id: "blk-3", type: "image", src: api, alt: 'Foto "principal"' },
        { id: "blk-4", type: "input", text: "Tu email" },
        { id: "blk-5", type: "divider" },
      ],
    };
    const html = renderDesignBlockHtml(block);
    expect(html).toContain('class="fw-block fw-section"');
    expect(html).toContain('data-fw-id="blk-1"');
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>alert(1)");
    expect(html).toContain('src="assets/hero.png"');
    expect(html).toContain('alt="Foto &quot;principal&quot;"');
    expect(html).toContain('placeholder="Tu email"');
    expect(html).toContain("<hr");
  });

  test("generates the full index.html document with viewport, styles link and page host", () => {
    const html = generateDesignHtml({
      slug: "mi-landing",
      name: "Mi Landing",
      blocks: [
        createDesignBlock("heading", "blk-1"),
        { id: "blk-2", type: "image", src: designAssetApiUrl("mi-landing", "assets/a.webp"), alt: "A" },
      ],
    });
    expect(html).toContain("<!doctype html>");
    expect(html).toContain('name="viewport"');
    expect(html).toContain('<link rel="stylesheet" href="styles.css"');
    expect(html).toContain('<div id="page" data-design="mi-landing">');
    expect(html).toContain('class="fw-block fw-heading"');
    expect(html).toContain('data-fw-id="blk-2"');
    expect(html).toContain('src="assets/a.webp"');
    expect(html).toContain("Mi Landing");
  });

  test("builds and parses design.json metadata", () => {
    const json = buildDesignJson({
      name: "Mi Landing",
      designSystem: "md3",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-02T00:00:00.000Z",
      blocks: [createDesignBlock("heading", "blk-1")],
    });
    const parsed = parseDesignJson(json);
    expect(parsed.name).toBe("Mi Landing");
    expect(parsed.designSystem).toBe("md3");
    expect(parsed.createdAt).toBe("2025-01-01T00:00:00.000Z");
    expect(parsed.blocks?.length).toBe(1);
    expect(parseDesignJson({ name: "X", blocks: [] }).name).toBe("X");
  });
});
