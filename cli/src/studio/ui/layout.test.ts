/** Layout contract for narrow rails, compact tree rows, readable documents and contained overflow. */
import { describe, expect, test } from "bun:test";
import { CLIENT_JS } from "./client.js";
import { STUDIO_CSS } from "./styles.js";
import { TOKENS_CSS } from "./tokens.js";

function cssBlock(selector: string): string {
  const marker = `\n${selector} {\n`;
  const start = STUDIO_CSS.indexOf(marker);
  if (start === -1) throw new Error(`CSS is missing the rule ${selector}`);
  const end = STUDIO_CSS.indexOf("\n}\n", start);
  return STUDIO_CSS.slice(start, end === -1 ? undefined : end);
}

function clientSource(name: string): string {
  const start = CLIENT_JS.indexOf(`function ${name}(`);
  if (start === -1) throw new Error(`client is missing ${name}`);
  const end = CLIENT_JS.indexOf("\n  function ", start + 1);
  return CLIENT_JS.slice(start, end === -1 ? undefined : end);
}

describe("studio layout for real specs trees (S6)", () => {
  test("rails are narrower on desktop and the outline hides below 1280px", () => {
    expect(TOKENS_CSS).toContain("--rail-width: clamp(220px, 20vw, 280px)");
    expect(TOKENS_CSS).toContain("--toc-width: 200px");
    expect(STUDIO_CSS).toContain("grid-template-columns: var(--rail-width) minmax(0, 1fr) var(--toc-width)");
    expect(STUDIO_CSS).toContain("@media (max-width: 1280px)");
    expect(STUDIO_CSS).toContain("grid-template-columns: var(--rail-width) minmax(0, 1fr);");
  });

  test("search stays inside the rail with the shortcut aligned right", () => {
    const field = cssBlock(".field");
    expect(field).toContain("width: 100%");
    expect(field).toContain("min-width: 0");
    expect(field).toContain("box-sizing: border-box");

    const input = cssBlock(".field__input");
    expect(input).toContain("flex: 1 1 0");
    expect(input).toContain("min-width: 0");

    expect(cssBlock(".field kbd")).toContain("margin-left: auto");
    expect(cssBlock(".segmented")).toContain("min-width: 0");
    expect(cssBlock(".rail__body")).toContain("overflow-x: hidden");
  });

  test("directory tree rows are single line, compact and tonal when selected", () => {
    const row = cssBlock(".row");
    expect(row).toContain("grid-template-columns: minmax(0, 1fr) auto");
    expect(row).toContain("min-height: 34px");

    const name = cssBlock(".row__name");
    expect(name).toContain("text-overflow: ellipsis");
    expect(name).toContain("white-space: nowrap");

    const meta = cssBlock(".row__meta");
    expect(meta).toContain("text-align: right");
    expect(meta).toContain("text-overflow: ellipsis");
    expect(meta).toContain("max-width: 9rem");

    const children = cssBlock(".tree__children");
    expect(children).toContain("margin-left: var(--space-3xs)");
    expect(children).toContain("padding-left: var(--space-3xs)");
    expect(cssBlock(".row[aria-current='true']")).toContain("border-radius: var(--shape-full)");

    const tree = clientSource("renderTreeNodes");
    expect(tree).toContain("tree__toggle");
    expect(tree).toContain("row__name");
    expect(tree).toContain("text: node.name");
  });

  test("directory folders start collapsed unless expanded or filtering", () => {
    const src = clientSource("renderTreeNodes");
    expect(src).toContain("var open = filter ? true : state.expanded[key] === true;");
    expect(src).not.toContain("depth < 2");
  });

  test("reader tables scroll inside their wrapper and code blocks do not overflow", () => {
    const wrap = cssBlock(".doc .table-wrap");
    expect(wrap).toContain("overflow-x: auto");
    expect(wrap).toContain("max-width: 100%");
    expect(cssBlock(".doc table")).toContain("width: 100%");
    expect(STUDIO_CSS).toContain("min-width: 7rem");
    expect(cssBlock(".doc pre")).toContain("overflow-x: auto");
    expect(cssBlock(".doc pre")).toContain("max-width: 100%");

    expect(CLIENT_JS).toContain("function wrapTables(");
    expect(CLIENT_JS).toContain("'table-wrap'");
    expect(clientSource("renderSpecDoc")).toContain("wrapTables(article)");
    expect(clientSource("renderSkillDoc")).toContain("wrapTables(article)");
  });

  test("status bar shrinks path and counts with ellipsis and has no shortcut hints", () => {
    expect(cssBlock(".statusbar")).toContain("overflow: hidden");
    expect(cssBlock(".statusbar")).toContain("min-width: 0");
    const item = cssBlock(".statusbar__item");
    expect(item).toContain("min-width: 0");
    expect(item).toContain("text-overflow: ellipsis");
    expect(STUDIO_CSS).not.toContain(".statusbar__hint");
    expect(STUDIO_CSS).not.toContain(".statusbar kbd");
    expect(CLIENT_JS).toContain("counts.title = bits.join");
  });

  test("mobile hides the bottom status bar and gives its space to the content", () => {
    const start = STUDIO_CSS.indexOf("@media (max-width: 820px) {\n  .shell {");
    expect(start).toBeGreaterThan(-1);
    const mobile = STUDIO_CSS.slice(start, start + 1300);
    expect(mobile).toContain("padding-bottom: 0");
    expect(mobile).toContain(".statusbar {\n    display: none;\n  }");
    expect(mobile).toContain("bottom: 0;");
    expect(mobile).toContain("inset: var(--header-height) 0 0 0;");
    expect(mobile).not.toContain("statusbar-height");
  });

  test("skill rows show the readable name on its own line with a compact meta below", () => {
    const row = cssBlock(".row--skill");
    expect(row).toContain("grid-template-columns: minmax(0, 1fr)");
    expect(row).toContain("min-height:");
    const name = cssBlock(".row--skill .row__name");
    expect(name).toContain("white-space: normal");
    expect(name).toContain("overflow-wrap: anywhere");
    expect(name).not.toContain("text-overflow: ellipsis");
    const meta = cssBlock(".row--skill .row__meta");
    expect(meta).toContain("max-width: none");
    expect(meta).toContain("text-align: left");
  });
});

describe("studio specs tree icons and image reader (S7)", () => {
  test("fileKind classifies markdown/text and supported images, not svg", () => {
    const src = clientSource("fileKind");
    expect(src).toContain("\\.(png|jpe?g|webp)$");
    expect(src).toContain("\\.(md|markdown|txt)$");
    expect(src).toContain("return 'image'");
    expect(src).toContain("return 'text'");
  });

  test("tree renders an inline svg icon per file type with primary color on selection", () => {
    const src = clientSource("fileIcon");
    expect(src).toContain("<svg");
    expect(src).toContain("fileKind(name)");
    const tree = clientSource("renderTreeNodes");
    expect(tree).toContain("row__icon");
    expect(tree).toContain("fileIcon(node.name)");
    expect(tree).toContain("text: node.name");

    const icon = cssBlock(".row__icon");
    expect(icon).toContain("width:");
    expect(icon).toContain("height:");
    expect(icon).toContain("color: var(--on-surface-variant)");
    expect(cssBlock(".row[aria-current='true'] .row__icon")).toContain("color: var(--primary)");
    expect(cssBlock(".tree__chevron")).toContain("width:");
  });

  test("image specs render a secure preview with header, copy, new-tab link and empty toc", () => {
    const src = clientSource("renderSpecDoc");
    expect(src).toContain("fileKind(doc.path) === 'image'");
    expect(src).toContain("'/api/specs/asset?path='");
    expect(src).toContain("Copiar ruta");
    expect(src).toContain("spec-image__img");
    expect(src).toContain("target: '_blank'");
    expect(src).toContain("rel: 'noopener'");
    expect(src).toContain("renderToc([], 'specs')");
    expect(src).toContain("No se pudo cargar la imagen");

    const load = clientSource("loadSpecDoc");
    expect(load).toContain("fileKind(path) === 'image'");
    expect(load).toContain("findSpecNode");

    const figure = cssBlock(".spec-image");
    expect(figure).toContain("border-radius:");
    expect(figure).toContain("background:");
    expect(figure).toContain("max-width: 100%");
    expect(cssBlock(".spec-image__img")).toContain("max-width: 100%");
    expect(cssBlock(".spec-image__img")).toContain("height: auto");
    expect(cssBlock(".spec-image__img")).toContain("border-radius:");
  });
});
