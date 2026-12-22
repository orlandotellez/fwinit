/**
 * Embedded design-system preview snapshots extracted from the real galleries
 * so the installed CLI shows palette and typography without a repo checkout.
 */
export interface EmbeddedDesignPreview {
  title: string;
  brief: string;
  fontFamily: string;
  palette: readonly { token: string; hex: string }[];
}

export const EMBEDDED_DESIGN_PREVIEWS: Readonly<
  Record<string, EmbeddedDesignPreview>
> = {
  md3: {
    title: "Material Design 3 · Galería de componentes",
    brief:
      "Página HTML y CSS autocontenida que muestra todos los componentes y tokens de Material Design 3, con tema claro y oscuro.",
    fontFamily:
      "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif",
    palette: [
      { token: "--primary", hex: "#6750A4" },
      { token: "--secondary", hex: "#625B71" },
      { token: "--tertiary", hex: "#7D5260" },
      { token: "--error", hex: "#B3261E" },
      { token: "--surface", hex: "#FEF7FF" },
      { token: "--surface-container", hex: "#F3EDF7" },
      { token: "--background", hex: "#FEF7FF" },
      { token: "--on-surface", hex: "#1D1B20" },
    ],
  },
  hig: {
    title: "Apple Human Interface Guidelines · Galería de componentes",
    brief: "Listas agrupadas, sidebar translúcida y acento del sistema.",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"SF Pro Display\", \"Helvetica Neue\", Helvetica, Arial, sans-serif",
    palette: [
      { token: "--tint", hex: "#007AFF" },
      { token: "--bg", hex: "#F2F2F7" },
      { token: "--bg-elevated", hex: "#FFFFFF" },
      { token: "--label", hex: "#000000" },
      { token: "--green", hex: "#34C759" },
      { token: "--red", hex: "#FF3B30" },
      { token: "--orange", hex: "#FF9500" },
      { token: "--purple", hex: "#AF52DE" },
    ],
  },
  skillset: {
    title: "Skillset · Galería de componentes",
    brief:
      "Sistema neutro con siete acentos y tarjetas hairline, se eligen en Ajustes.",
    fontFamily:
      "\"Plus Jakarta Sans\", system-ui, -apple-system, \"Segoe UI\", sans-serif",
    palette: [
      { token: "--bg-app", hex: "#f1f1f2" },
      { token: "--surface-sunken", hex: "#f6f6f7" },
      { token: "--text-primary", hex: "#17171a" },
      { token: "--text-secondary", hex: "#5e5e66" },
      { token: "--text-muted", hex: "#74747c" },
      { token: "--success", hex: "#3f8a57" },
      { token: "--danger", hex: "#c2574f" },
      { token: "--warning", hex: "#8a6114" },
    ],
  },
  skeleton: {
    title: "Skeleton · Galería de componentes",
    brief:
      "Monocromo oscuro con píldoras y esqueletos de carga, marco claro y barra de iconos.",
    fontFamily:
      "\"Inter\", system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif",
    palette: [
      { token: "--page", hex: "#101012" },
      { token: "--screen", hex: "#17171a" },
      { token: "--panel", hex: "#232327" },
      { token: "--solid", hex: "#ededef" },
      { token: "--text", hex: "#f4f4f6" },
      { token: "--text-2", hex: "#a2a2ab" },
      { token: "--danger", hex: "#e5a3a3" },
      { token: "--ok", hex: "#b9d9b9" },
    ],
  },
  pastel: {
    title: "Pastel · Galería de componentes",
    brief:
      "Barra lateral de color sólido, panel blanco y tarjetas grandes en tonos suaves.",
    fontFamily:
      "\"Plus Jakarta Sans\", system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif",
    palette: [
      { token: "--primary", hex: "#98316A" },
      { token: "--secondary", hex: "#715562" },
      { token: "--tertiary", hex: "#864E2C" },
      { token: "--error", hex: "#B3261E" },
      { token: "--surface", hex: "#FFF7FA" },
      { token: "--surface-container", hex: "#F6EAEF" },
      { token: "--on-surface", hex: "#21191C" },
      { token: "--outline", hex: "#847179" },
    ],
  },
  console: {
    title: "Console · Galería de componentes",
    brief:
      "Consola oscura y densa: barra lateral con árbol, tablas, gráfico de línea y tarjetas de estado.",
    fontFamily:
      "\"Inter\", system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif",
    palette: [
      { token: "--bg", hex: "#0f0f10" },
      { token: "--side", hex: "#141415" },
      { token: "--panel", hex: "#1b1b1c" },
      { token: "--line", hex: "#2a2a2c" },
      { token: "--text", hex: "#ececee" },
      { token: "--accent", hex: "#4c8dff" },
      { token: "--green", hex: "#3fb950" },
      { token: "--red", hex: "#f85149" },
    ],
  },
  fluent: {
    title: "Fluent 2 · Galería de componentes",
    brief:
      "Tokens alias de Fluent 2, Segoe UI Variable, tarjetas con sombra en capas y rampas de marca.",
    fontFamily:
      "\"Segoe UI Variable Text\", \"Segoe UI Variable\", \"Segoe UI\", system-ui, -apple-system, \"Helvetica Neue\", Arial, sans-serif",
    palette: [
      { token: "--colorBrandBackground", hex: "#0f6cbd" },
      { token: "--colorBrandBackground2", hex: "#ebf3fc" },
      { token: "--colorNeutralForeground1", hex: "#242424" },
      { token: "--colorNeutralBackground1", hex: "#ffffff" },
      { token: "--colorNeutralBackground3", hex: "#f5f5f5" },
      { token: "--colorNeutralStroke1", hex: "#d1d1d1" },
      { token: "--colorStatusSuccessForeground1", hex: "#0e700e" },
      { token: "--colorStatusDangerForeground1", hex: "#b10e1c" },
    ],
  },
  cajora: {
    title: "Cajora · Galería de componentes",
    brief:
      "Página HTML y CSS autocontenida que muestra los tokens y componentes del sistema Cajora, consola comercial oscura con siete temas de acento.",
    fontFamily:
      "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif",
    palette: [
      { token: "--bg", hex: "#080d0a" },
      { token: "--panel", hex: "#0f1613" },
      { token: "--text", hex: "#f1f6f2" },
      { token: "--text-2", hex: "#9baba1" },
      { token: "--accent", hex: "#2f9e63" },
      { token: "--ok", hex: "#38c67c" },
      { token: "--warn", hex: "#d9a23c" },
      { token: "--danger", hex: "#e25757" },
      { token: "--info", hex: "#5aa9e6" },
    ],
  },
};
