/**
 * Portable Unicode/ASCII badges for templates, technologies and dashboard apps.
 *
 * The badge carries a safe geometric glyph, an ASCII fallback and a brand color;
 * `formatBadge` paints it through chalk so truecolor degrades to 256/16 or plain
 * text whenever color is unavailable or disabled.
 */
import chalk from "chalk";
import { DASHBOARD_APPS, findTemplate, type Template } from "./templates.js";

export interface Badge {
  key: string;
  glyph: string;
  ascii: string;
  label: string;
  color: string;
}

type BadgeSeed = Omit<Badge, "label"> & { label?: string };

export const TECH_BADGES: Record<string, Badge> = {
  bun: { key: "bun", glyph: "◒", ascii: "BUN", label: "Bun", color: "#FBF0DF" },
  node: { key: "node", glyph: "⬡", ascii: "NOD", label: "Node.js", color: "#5FA04E" },
  dotnet: { key: "dotnet", glyph: "◆", ascii: "DOT", label: ".NET", color: "#8B5CF6" },
  flutter: { key: "flutter", glyph: "▲", ascii: "FLT", label: "Flutter", color: "#45B8F5" },
  postgres: { key: "postgres", glyph: "◉", ascii: "PG", label: "PostgreSQL", color: "#4B9CD3" },
  prisma: { key: "prisma", glyph: "△", ascii: "PRI", label: "Prisma", color: "#7C8BFF" },
  drizzle: { key: "drizzle", glyph: "∴", ascii: "DRZ", label: "Drizzle", color: "#C5F74F" },
  express: { key: "express", glyph: "◇", ascii: "EXP", label: "Express", color: "#B8C2CC" },
  fastify: { key: "fastify", glyph: "➤", ascii: "FST", label: "Fastify", color: "#4C8DFF" },
  axum: { key: "axum", glyph: "◆", ascii: "AXM", label: "Axum", color: "#F74C00" },
};

const TEMPLATE_BADGE_SEEDS: Record<string, BadgeSeed> = {
  aspnet: { key: "dotnet", glyph: "◆", ascii: "DOT", color: "#8B5CF6" },
  express: { key: "express", glyph: "◇", ascii: "EXP", color: "#B8C2CC" },
  fastify: { key: "fastify", glyph: "➤", ascii: "FST", color: "#4C8DFF" },
  axum: { key: "axum", glyph: "◆", ascii: "AXM", color: "#F74C00" },
  "nodejs-vanilla": { key: "node", glyph: "⬡", ascii: "NOD", color: "#5FA04E" },
  astro: { key: "astro", glyph: "✦", ascii: "AST", color: "#FF5D01" },
  tauri: { key: "tauri", glyph: "◈", ascii: "TAU", color: "#FFC131" },
  "react-native": { key: "react-native", glyph: "⬢", ascii: "RN", color: "#61DAFB" },
  flutter: { key: "flutter", glyph: "▲", ascii: "FLT", color: "#45B8F5" },
  md3: { key: "md3", glyph: "●", ascii: "M3", color: "#D0BCFF" },
  hig: { key: "hig", glyph: "◐", ascii: "HIG", color: "#007AFF" },
  skillset: { key: "skillset", glyph: "■", ascii: "SKL", color: "#8F8F95" },
  skeleton: { key: "skeleton", glyph: "□", ascii: "SKN", color: "#EDEDEF" },
  pastel: { key: "pastel", glyph: "◍", ascii: "PST", color: "#FFA8D1" },
  console: { key: "console", glyph: "▣", ascii: "CON", color: "#4C8DFF" },
  fluent: { key: "fluent", glyph: "▤", ascii: "FLU", color: "#0F6CBD" },
  cajora: { key: "cajora", glyph: "▶", ascii: "CAJ", color: "#2F9E63" },
};

const APP_BADGE_SEEDS: Record<string, Omit<Badge, "label">> = {
  barberia: { key: "barberia", glyph: "◒", ascii: "BAR", color: "#FFAFA5" },
  inventario: { key: "inventario", glyph: "▦", ascii: "INV", color: "#8FDC9C" },
  pos: { key: "pos", glyph: "▣", ascii: "POS", color: "#FFD166" },
  agenda: { key: "agenda", glyph: "◷", ascii: "AGE", color: "#9CC6FF" },
  restaurante: { key: "restaurante", glyph: "◍", ascii: "RES", color: "#FFB07C" },
  finanzas: { key: "finanzas", glyph: "◈", ascii: "FIN", color: "#DDB5EF" },
  rrhh: { key: "rrhh", glyph: "▤", ascii: "RRH", color: "#7EE0D2" },
  crm: { key: "crm", glyph: "◉", ascii: "CRM", color: "#F6C177" },
};

export function templateBadge(template: Template | string): Badge {
  if (typeof template !== "string") {
    const seed =
      TEMPLATE_BADGE_SEEDS[template.folder.toLowerCase()] ??
      TEMPLATE_BADGE_SEEDS[template.name.toLowerCase()];
    if (seed !== undefined) return { ...seed, label: template.name };
    return {
      key: template.folder.toLowerCase(),
      glyph: "◇",
      ascii: template.folder.slice(0, 3).toUpperCase(),
      label: template.name,
      color: "#B8C2CC",
    };
  }
  const found = findTemplate(template);
  if (found !== undefined) return templateBadge(found);
  const seed = TEMPLATE_BADGE_SEEDS[template.toLowerCase()];
  if (seed !== undefined) {
    return { ...seed, label: template.toUpperCase() };
  }
  return {
    key: template.toLowerCase(),
    glyph: "◇",
    ascii: template.slice(0, 3).toUpperCase(),
    label: template,
    color: "#B8C2CC",
  };
}

export function appBadge(slug: string): Badge {
  const normalized = slug.toLowerCase();
  const seed = APP_BADGE_SEEDS[normalized];
  const label =
    DASHBOARD_APPS.find((app) => app.slug === normalized)?.label ?? slug;
  if (seed !== undefined) return { ...seed, label };
  return {
    key: normalized,
    glyph: "◇",
    ascii: normalized.slice(0, 3).toUpperCase(),
    label,
    color: "#B8C2CC",
  };
}

export function formatBadge(
  badge: Badge,
  options: { color?: boolean; ascii?: boolean } = {}
): string {
  const colorAllowed = options.color ?? chalk.level > 0;
  const useAscii = options.ascii === true || !colorAllowed || chalk.level === 0;
  const glyph = useAscii ? badge.ascii : badge.glyph;
  const text = `${glyph} ${badge.label}`;
  if (!colorAllowed || chalk.level === 0) return text;
  return chalk.hex(badge.color)(text);
}
