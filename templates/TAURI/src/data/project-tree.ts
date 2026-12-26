// Project structure model, connector-glyph renderer and startup steps for the Proyecto view.
export interface ProjectNode {
  name: string;
  description: string;
  children?: ProjectNode[];
}

const BRANCH_GLYPH = "├── ";
const LAST_GLYPH = "└── ";
const VERTICAL_GLYPH = "│   ";
const EMPTY_GLYPH = "    ";

function appendNodeLines(
  node: ProjectNode,
  prefix: string,
  isLast: boolean,
  isRoot: boolean,
  lines: string[],
) {
  if (isRoot) {
    lines.push(node.name);
  } else {
    lines.push(`${prefix}${isLast ? LAST_GLYPH : BRANCH_GLYPH}${node.name}`);
  }
  const children = node.children;
  if (children === undefined) return;
  const childPrefix = isRoot ? "" : prefix + (isLast ? EMPTY_GLYPH : VERTICAL_GLYPH);
  children.forEach((child, index) => {
    appendNodeLines(child, childPrefix, index === children.length - 1, false, lines);
  });
}

export function renderProjectTree(root: ProjectNode): string {
  const lines: string[] = [];
  appendNodeLines(root, "", true, true, lines);
  return lines.join("\n");
}

export const tauriProjectTreeNode: ProjectNode = {
  name: "tauri-app/",
  description: "Raíz del dashboard de escritorio con React 19, Vite 7 y Tauri 2.",
  children: [
    {
      name: "index.html",
      description: "Documento HTML con el script previo al pintado que aplica el tema guardado.",
    },
    {
      name: "package.json",
      description: "Dependencias y scripts de Vite, React 19, Tauri 2 y lucide-react.",
    },
    {
      name: "tsconfig.json",
      description: "TypeScript estricto con el alias @/ y salida sin emitir.",
    },
    {
      name: "vite.config.ts",
      description: "Configuración de Vite con React, alias @/ y puerto 1420.",
    },
    {
      name: "README.md",
      description: "Guía de instalación, scripts, diseño compartido y estructura del template.",
    },
    {
      name: "config-api.json.example",
      description: "Ejemplo de configuración del API para producción con URL y metadatos.",
    },
    {
      name: ".env.example",
      description: "Variables de entorno de ejemplo para VITE_API_URL y VITE_APP_ENV.",
    },
    {
      name: "template.json",
      description: "Metadatos del template para el CLI de fwinit.",
    },
    {
      name: ".gitignore",
      description: "Ignora node_modules, dist, target y archivos locales del proyecto.",
    },
    {
      name: "src/",
      description: "Código del frontend: tema compartido, componentes, datos y pantallas.",
      children: [
        {
          name: "main.tsx",
          description: "Punto de entrada: monta ThemeProvider, SnackBar y AppBootstrap sobre App.",
        },
        {
          name: "App.tsx",
          description: "Layout y navegación por vistas: Dashboard, Proyecto, Sistemas y Configuración.",
        },
        {
          name: "styles.css",
          description: "Tokens compartidos de fwinit y estilos de componentes y pantallas.",
        },
        {
          name: "vite-env.d.ts",
          description: "Tipos de Vite para import.meta.env.",
        },
        {
          name: "lib/",
          description: "Tema, configuración del API y cliente HTTP compartido.",
          children: [
            {
              name: "theme.tsx",
              description: "ThemeProvider y useTheme con preferencia system/light/dark persistida.",
            },
            {
              name: "api-config.ts",
              description: "Resuelve la URL del API, el bootstrap y el health check.",
            },
            {
              name: "fetch.ts",
              description: "crossFetch: invoke http_request en Tauri y fetch nativo en web.",
            },
          ],
        },
        {
          name: "context/",
          description: "Bootstrap de la app al arrancar.",
          children: [
            {
              name: "AppBootstrap.tsx",
              description: "Splash, resolución de configuración y pantalla manual de URL.",
            },
          ],
        },
        {
          name: "components/",
          description: "Componentes reutilizables del dashboard.",
          children: [
            {
              name: "common/",
              description: "Piezas comunes: marca, tema, carga, avisos y métricas.",
              children: [
                {
                  name: "FwinitLogo.tsx",
                  description: "Wordmark ASCII de fwinit en accent con ajuste automático de ancho.",
                },
                {
                  name: "ThemeToggle.tsx",
                  description: "Selector compacto de tema sistema, claro y oscuro.",
                },
                {
                  name: "Spinner.tsx",
                  description: "Indicador de carga circular con el token accent.",
                },
                {
                  name: "SnackBar.tsx",
                  description: "Provider y aviso flotante temporal con tonos semánticos.",
                },
                {
                  name: "StatCard.tsx",
                  description: "Card de métrica con icono, valor y pista.",
                },
              ],
            },
            {
              name: "layout/",
              description: "Estructura de navegación del dashboard.",
              children: [
                {
                  name: "Sidebar.tsx",
                  description: "Navegación lateral con marca, ítems y footer de tema.",
                },
                {
                  name: "Topbar.tsx",
                  description: "Barra superior con título, subtítulo, badge de entorno y nav móvil.",
                },
              ],
            },
          ],
        },
        {
          name: "data/",
          description: "Datos estáticos de las pantallas del dashboard.",
          children: [
            {
              name: "templates.ts",
              description: "Catálogo de templates de fwinit con capa, runtime y descripción.",
            },
            {
              name: "project-tree.ts",
              description: "Árbol real del template Tauri, helper de render y pasos de arranque.",
            },
            {
              name: "design-systems.ts",
              description: "Catálogo de sistemas de diseño con nombre, acento y comando.",
            },
          ],
        },
        {
          name: "pages/",
          description: "Vistas del dashboard.",
          children: [
            {
              name: "Dashboard.tsx",
              description: "Stats, health del API y tabla de templates.",
            },
            {
              name: "Settings.tsx",
              description: "Formulario de URL del API y prueba de conexión.",
            },
            {
              name: "Proyecto.tsx",
              description: "Árbol del proyecto, pasos para arrancar y nota de configuración.",
            },
            {
              name: "Sistemas.tsx",
              description: "Catálogo de sistemas de diseño y comandos del CLI.",
            },
          ],
        },
      ],
    },
    {
      name: "src-tauri/",
      description: "Backend nativo en Rust y configuración de la app de escritorio.",
      children: [
        {
          name: "Cargo.toml",
          description: "Dependencias de Rust: Tauri 2, reqwest con rustls, serde y tokio.",
        },
        {
          name: "build.rs",
          description: "Script de build de Tauri.",
        },
        {
          name: "tauri.conf.json",
          description: "Ventana, permisos y build de la app con devUrl en el puerto 1420.",
        },
        {
          name: "capabilities/",
          description: "Permisos de la ventana principal.",
          children: [
            {
              name: "default.json",
              description: "Permisos por defecto de la ventana main.",
            },
          ],
        },
        {
          name: "src/",
          description: "Código Rust: entry point, comandos nativos y cliente HTTP.",
          children: [
            {
              name: "lib.rs",
              description: "Entry point y comando http_request expuesto a la webview.",
            },
            {
              name: "http_client.rs",
              description: "Cliente reqwest con pooling y timeouts.",
            },
            {
              name: "main.rs",
              description: "Arranque del binario de escritorio de Tauri.",
            },
          ],
        },
      ],
    },
  ],
};

export const tauriProjectTree = renderProjectTree(tauriProjectTreeNode);

export interface ProjectStartStep {
  title: string;
  detail: string;
  command: string;
}

export const projectStartSteps: ProjectStartStep[] = [
  {
    title: "Instalar dependencias",
    detail: "Instala React 19, Vite 7, TypeScript, lucide-react y el CLI de Tauri.",
    command: "npm install",
  },
  {
    title: "Abrir la app de escritorio",
    detail: "Compila Rust y abre la ventana nativa; requiere el toolchain estable de Rust (https://rustup.rs).",
    command: "npm run tauri dev",
  },
  {
    title: "Probar solo el frontend",
    detail: "Levanta Vite sin Rust en http://localhost:1420.",
    command: "npm run dev",
  },
  {
    title: "Compilar el frontend",
    detail: "Genera el bundle de producción en dist/.",
    command: "npm run build",
  },
];
