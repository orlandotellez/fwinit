// Bundled fwinit design systems catalog with accent, description and CLI command.
export interface DesignSystemInfo {
  id: string;
  name: string;
  description: string;
  accent: string;
  command: string;
}

export const designSystems: DesignSystemInfo[] = [
  {
    id: "md3",
    name: "Material Design 3",
    description: "El sistema base: tokens, siete temas de color, claro y oscuro.",
    accent: "#6750A4",
    command: "fwinit design md3 mi-proyecto",
  },
  {
    id: "hig",
    name: "Apple · Human Interface Guidelines",
    description: "Listas agrupadas, sidebar translúcida y acento del sistema.",
    accent: "#007AFF",
    command: "fwinit design hig mi-proyecto",
  },
  {
    id: "skillset",
    name: "Skillset · neutro",
    description: "Sistema neutro con siete acentos y tarjetas hairline.",
    accent: "#17171A",
    command: "fwinit design skillset mi-proyecto",
  },
  {
    id: "skeleton",
    name: "Skeleton · wireframe",
    description: "Monocromo oscuro con píldoras, esqueletos de carga y barra de iconos.",
    accent: "#101012",
    command: "fwinit design skeleton mi-proyecto",
  },
  {
    id: "pastel",
    name: "Pastel · tarjetas suaves",
    description: "Barra lateral de color sólido, panel blanco y tarjetas grandes suaves.",
    accent: "#98316A",
    command: "fwinit design pastel mi-proyecto",
  },
  {
    id: "console",
    name: "Console · estilo opencode",
    description: "Consola oscura y densa: árbol lateral, tablas, gráficos y estados.",
    accent: "#4C8DFF",
    command: "fwinit design console mi-proyecto",
  },
  {
    id: "fluent",
    name: "Fluent 2 · Microsoft",
    description: "Tokens alias de Fluent 2, Segoe UI Variable y sombras en capas.",
    accent: "#0F6CBD",
    command: "fwinit design fluent mi-proyecto",
  },
  {
    id: "cajora",
    name: "Cajora · consola comercial",
    description: "Consola comercial oscura con siete temas de acento.",
    accent: "#2F9E63",
    command: "fwinit design cajora mi-proyecto",
  },
];
