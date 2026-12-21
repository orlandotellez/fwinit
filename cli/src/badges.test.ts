/** Portable template badges: coverage, glyph/label/color shape and plain fallback. */
import { afterEach, describe, expect, test } from "bun:test";
import chalk from "chalk";
import { TEMPLATES, findTemplate } from "./templates.js";
import { appBadge, formatBadge, templateBadge, TECH_BADGES } from "./badges.js";

const ANSI = /\u001b\[[0-9;]*m/;
const savedLevel = chalk.level;

afterEach(() => {
  chalk.level = savedLevel;
});

describe("templateBadge", () => {
  test("every template has a glyph, ASCII fallback, label and color", () => {
    for (const template of TEMPLATES) {
      const badge = templateBadge(template);
      expect(badge.glyph.length, template.folder).toBeGreaterThan(0);
      expect(badge.ascii.length, template.folder).toBeGreaterThan(0);
      expect(badge.label.length, template.folder).toBeGreaterThan(0);
      expect(badge.color, template.folder).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(badge.label, template.folder).toBe(template.name);
    }
  });

  test("covers the landing tech set", () => {
    for (const key of [
      "bun",
      "node",
      "dotnet",
      "flutter",
      "postgres",
      "prisma",
      "drizzle",
      "express",
      "fastify",
    ]) {
      expect(TECH_BADGES[key], key).toBeDefined();
      expect(TECH_BADGES[key].glyph.length, key).toBeGreaterThan(0);
      expect(TECH_BADGES[key].ascii.length, key).toBeGreaterThan(0);
      expect(TECH_BADGES[key].color, key).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  test("resolves a template by alias as well as by object", () => {
    expect(templateBadge("astro").label).toBe(findTemplate("astro")!.name);
    expect(templateBadge("md3").label).toBe("MD3");
  });
});

describe("appBadge", () => {
  test("every dashboard app has a portable badge", () => {
    for (const slug of [
      "barberia",
      "inventario",
      "pos",
      "agenda",
      "restaurante",
      "finanzas",
      "rrhh",
      "crm",
    ]) {
      const badge = appBadge(slug);
      expect(badge.glyph.length, slug).toBeGreaterThan(0);
      expect(badge.ascii.length, slug).toBeGreaterThan(0);
      expect(badge.label.length, slug).toBeGreaterThan(0);
      expect(badge.color, slug).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });
});

describe("formatBadge", () => {
  test("NO_COLOR falls back to ASCII with no escapes", () => {
    chalk.level = 0;
    const badge = templateBadge("fastify");
    const out = formatBadge(badge);
    expect(out).not.toMatch(ANSI);
    expect(out).toContain(badge.ascii);
    expect(out).toContain(badge.label);
  });

  test("color mode paints with chalk and strips on level 0", () => {
    chalk.level = 3;
    const badge = templateBadge("fastify");
    expect(formatBadge(badge, { color: true })).toMatch(ANSI);
    expect(formatBadge(badge, { color: false })).not.toMatch(ANSI);
    chalk.level = 0;
    expect(formatBadge(badge, { color: true })).not.toMatch(ANSI);
  });

  test("ascii option forces the portable fallback even with color", () => {
    chalk.level = 3;
    const badge = templateBadge("fastify");
    const out = formatBadge(badge, { color: true, ascii: true });
    expect(out).toContain(badge.ascii);
    expect(out).not.toContain(badge.glyph);
  });
});
