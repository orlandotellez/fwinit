import { existsSync } from "node:fs";
import { join } from "node:path";
import { resolveTemplatesRoot } from "./studio/resources.js";

export type TemplateRuntime = "node" | "bun" | "dotnet" | "flutter" | "rust";

export type TemplateLayer = "backend" | "frontend";

export interface DashboardApp {
  slug: string;
  label: string;
}

export interface Template {
  name: string;
  alias: string[];
  description: string;
  folder: string;
  runtime: TemplateRuntime;
  layer: TemplateLayer;
  apps?: readonly DashboardApp[];
}

export const DASHBOARD_APPS: readonly DashboardApp[] = [
  { slug: "barberia", label: "Barbería" },
  { slug: "inventario", label: "Inventario" },
  { slug: "pos", label: "Punto de venta" },
  { slug: "agenda", label: "Agenda" },
  { slug: "restaurante", label: "Restaurante + KDS" },
  { slug: "finanzas", label: "Finanzas" },
  { slug: "rrhh", label: "RRHH" },
  { slug: "crm", label: "CRM" },
];

export const TEMPLATES: Template[] = [
  {
    name: "ASP.NET",
    alias: ["aspnet", "dotnet", "csharp"],
    description: "API REST con ASP.NET Core, Clean Architecture y C#",
    folder: "ASPNET",
    runtime: "dotnet",
    layer: "backend",
  },
  {
    name: "Express",
    alias: ["express"],
    description: "API REST con Express, Drizzle ORM, PostgreSQL, TypeScript y Node (npm, pnpm o bun)",
    folder: "EXPRESS",
    runtime: "node",
    layer: "backend",
  },
  {
    name: "Fastify",
    alias: ["fastify"],
    description: "API REST con Fastify, Drizzle ORM, PostgreSQL, TypeScript y Node (npm, pnpm o bun)",
    folder: "FASTIFY",
    runtime: "node",
    layer: "backend",
  },
  {
    name: "Axum",
    alias: ["axum", "rust"],
    description: "API REST con Axum, SQLx, PostgreSQL y Rust",
    folder: "AXUM",
    runtime: "rust",
    layer: "backend",
  },
  {
    name: "Node.js Vanilla",
    alias: ["nodejs", "vanilla", "node"],
    description: "API con Node.js puro, Prisma, TypeScript y tsx",
    folder: "NODEJS-VANILLA",
    runtime: "node",
    layer: "backend",
  },
  {
    name: "Astro",
    alias: ["astro"],
    description: "Landing estática con Astro 7 y TypeScript",
    folder: "ASTRO",
    runtime: "node",
    layer: "frontend",
  },
  {
    name: "Tauri",
    alias: ["tauri"],
    description: "Dashboard de escritorio con React, Vite y Tauri 2",
    folder: "TAURI",
    runtime: "node",
    layer: "frontend",
  },
  {
    name: "React Native",
    alias: ["react-native", "rn", "expo"],
    description: "App móvil con React Native, Expo y TypeScript",
    folder: "REACT-NATIVE",
    runtime: "node",
    layer: "frontend",
  },
  {
    name: "Flutter",
    alias: ["flutter", "dart", "fwiflu"],
    description: "App multiplataforma con Flutter, Clean Architecture y Riverpod",
    folder: "FLUTTER",
    runtime: "flutter",
    layer: "frontend",
  },
  {
    name: "MD3",
    alias: ["md3", "material-design-3"],
    description:
      "Dashboards estáticos de Material Design 3: 8 apps en HTML, CSS y JS, sin build",
    folder: "MD3",
    runtime: "node",
    layer: "frontend",
    apps: DASHBOARD_APPS,
  },
  {
    name: "HIG",
    alias: ["hig", "apple", "human-interface-guidelines"],
    description:
      "Dashboards estáticos de Apple Human Interface Guidelines: 8 apps en HTML, CSS y JS, sin build",
    folder: "HIG",
    runtime: "node",
    layer: "frontend",
    apps: DASHBOARD_APPS,
  },
  {
    name: "SKILLSET",
    alias: ["skillset"],
    description:
      "Dashboards estáticos de Skillset neutro: 8 apps en HTML, CSS y JS, sin build",
    folder: "SKILLSET",
    runtime: "node",
    layer: "frontend",
    apps: DASHBOARD_APPS,
  },
  {
    name: "SKELETON",
    alias: ["skeleton"],
    description:
      "Dashboards estáticos de Skeleton wireframe: 8 apps en HTML, CSS y JS, sin build",
    folder: "SKELETON",
    runtime: "node",
    layer: "frontend",
    apps: DASHBOARD_APPS,
  },
  {
    name: "PASTEL",
    alias: ["pastel"],
    description:
      "Dashboards estáticos de Pastel tarjetas suaves: 8 apps en HTML, CSS y JS, sin build",
    folder: "PASTEL",
    runtime: "node",
    layer: "frontend",
    apps: DASHBOARD_APPS,
  },
  {
    name: "CONSOLE",
    alias: ["console"],
    description:
      "Dashboards estáticos de Console estilo opencode: 8 apps en HTML, CSS y JS, sin build",
    folder: "CONSOLE",
    runtime: "node",
    layer: "frontend",
    apps: DASHBOARD_APPS,
  },
  {
    name: "FLUENT",
    alias: ["fluent", "fluent-2"],
    description:
      "Dashboards estáticos de Fluent 2 Microsoft: 8 apps en HTML, CSS y JS, sin build",
    folder: "FLUENT",
    runtime: "node",
    layer: "frontend",
    apps: DASHBOARD_APPS,
  },
  {
    name: "CAJORA",
    alias: ["cajora"],
    description:
      "Dashboards estáticos de Cajora: 8 apps en HTML, CSS y JS, sin build",
    folder: "CAJORA",
    runtime: "node",
    layer: "frontend",
    apps: DASHBOARD_APPS,
  },
];

export function getTemplatesByLayer(layer: TemplateLayer): Template[] {
  return TEMPLATES.filter((t) => t.layer === layer);
}

export function isDashboardTemplate(template: Template): boolean {
  return (template.apps?.length ?? 0) > 0;
}

export function getFullStackFrontendTemplates(): Template[] {
  return getTemplatesByLayer("frontend").filter(
    (t) => !isDashboardTemplate(t)
  );
}

export function listTemplates(resourcesRoot?: string): Template[] {
  const templatesRoot = resolveTemplatesRoot(resourcesRoot);
  if (templatesRoot === null) return [...TEMPLATES];
  return TEMPLATES.filter((t) => existsSync(join(templatesRoot, t.folder)));
}

export function getDesignSystemTemplates(resourcesRoot?: string): Template[] {
  return listTemplates(resourcesRoot).filter((t) => isDashboardTemplate(t));
}

export function findDashboardApp(
  template: Template,
  input: string
): DashboardApp | undefined {
  const normalized = input.toLowerCase().trim();
  return template.apps?.find((app) => app.slug === normalized);
}

export function findTemplate(input: string): Template | undefined {
  const normalized = input.toLowerCase().trim();
  return TEMPLATES.find(
    (t) =>
      t.folder.toLowerCase() === normalized ||
      t.alias.includes(normalized)
  );
}