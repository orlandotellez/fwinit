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

  test("status bar shrinks path and counts with ellipsis without cutting controls", () => {
    expect(cssBlock(".statusbar")).toContain("overflow: hidden");
    expect(cssBlock(".statusbar")).toContain("min-width: 0");
    const item = cssBlock(".statusbar__item");
    expect(item).toContain("min-width: 0");
    expect(item).toContain("text-overflow: ellipsis");
    expect(cssBlock(".statusbar__hint")).toContain("flex: none");
    expect(CLIENT_JS).toContain("counts.title = bits.join");
  });
});
