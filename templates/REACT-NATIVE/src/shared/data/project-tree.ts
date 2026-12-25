// Project structure tree and getting-started steps for the Proyecto screen.
export interface ProjectNode {
  name: string;
  description: string;
  children?: ProjectNode[];
}

const BRANCH_GLYPH = '├── ';
const LAST_GLYPH = '└── ';
const VERTICAL_GLYPH = '│   ';
const EMPTY_GLYPH = '    ';

function appendNodeLines(
  node: ProjectNode,
  prefix: string,
  isLast: boolean,
  isRoot: boolean,
  lines: string[]
) {
  if (isRoot) {
    lines.push(node.name);
  } else {
    lines.push(`${prefix}${isLast ? LAST_GLYPH : BRANCH_GLYPH}${node.name}`);
  }
  const children = node.children;
  if (children === undefined) return;
  const childPrefix = isRoot ? '' : prefix + (isLast ? EMPTY_GLYPH : VERTICAL_GLYPH);
  children.forEach((child, index) => {
    appendNodeLines(child, childPrefix, index === children.length - 1, false, lines);
  });
}

export function renderProjectTree(root: ProjectNode): string {
  const lines: string[] = [];
  appendNodeLines(root, '', true, true, lines);
  return lines.join('\n');
}

export const reactNativeProjectTreeNode: ProjectNode = {
  name: 'mobile-app/',
  description: 'Raíz de la app Expo con Expo Router, TypeScript y el tema compartido.',
  children: [
    {
      name: 'app/',
      description: 'Rutas de Expo Router, con el shell de tabs y las pantallas.',
      children: [
        {
          name: '_layout.tsx',
          description: 'Proveedores de tema, autenticación y snackbar, guard de sesión y Stack raíz.',
        },
        {
          name: '+html.tsx',
          description: 'Documento HTML de web con el tema inicial y fondo sin parpadeo.',
        },
        {
          name: '+not-found.tsx',
          description: 'Pantalla 404 para rutas desconocidas.',
        },
        {
          name: 'login.tsx',
          description: 'Formulario de inicio de sesión validado con credenciales demo.',
        },
        {
          name: '(tabs)/',
          description: 'Grupo de rutas que comparten el sidebar y la navegación inferior.',
          children: [
            {
              name: '_layout.tsx',
              description: 'Shell responsive: sidebar en escritorio y bottom nav en mobile.',
            },
            {
              name: 'index.tsx',
              description: 'Inicio con el logo ASCII y accesos a Contador y Componentes.',
            },
            {
              name: 'posts/',
              description: 'Rutas anidadas de publicaciones dentro del shell.',
              children: [
                {
                  name: 'index.tsx',
                  description: 'Lista de publicaciones con carga, error, vacío y pull-to-refresh.',
                },
                {
                  name: '[id].tsx',
                  description: 'Detalle de una publicación con validación del id y reintento.',
                },
              ],
            },
            {
              name: 'profile.tsx',
              description: 'Perfil con cuenta, selector de tema, notificaciones y cierre de sesión.',
            },
            {
              name: 'counter.tsx',
              description: 'Contador con decremento, reinicio e incremento.',
            },
            {
              name: 'components.tsx',
              description: 'Galería viva de tokens y estados del kit de componentes.',
            },
            {
              name: 'proyecto.tsx',
              description: 'Esta pantalla: árbol del proyecto y pasos para arrancar.',
            },
            {
              name: 'sistemas.tsx',
              description: 'Catálogo de los ocho sistemas de diseño con su comando.',
            },
          ],
        },
      ],
    },
    {
      name: 'assets/',
      description: 'Recursos estáticos de la app.',
      children: [
        {
          name: 'images/',
          description: 'Iconos, splash, favicon y logos de React y Expo.',
        },
      ],
    },
    {
      name: 'scripts/',
      description: 'Scripts de mantenimiento del template.',
      children: [
        {
          name: 'reset-project.js',
          description: 'Mueve o borra app/ y deja una pantalla mínima con Stack.',
        },
      ],
    },
    {
      name: 'src/',
      description: 'Código de aplicación separado por features y shared.',
      children: [
        {
          name: 'features/',
          description: 'Dominio y estado de cada funcionalidad.',
          children: [
            {
              name: 'auth/',
              description: 'Autenticación en memoria del template.',
              children: [
                {
                  name: 'AuthContext.tsx',
                  description: 'Proveedor de sesión con login, logout y hook useAuth.',
                },
              ],
            },
            {
              name: 'posts/',
              description: 'Acceso a la API de publicaciones.',
              children: [
                {
                  name: 'posts.ts',
                  description: 'Cliente fetch con timeout, validación de forma y ApiFailure.',
                },
              ],
            },
          ],
        },
        {
          name: 'shared/',
          description: 'Componentes, datos y tokens reutilizables.',
          children: [
            {
              name: 'components/',
              description: 'UI compartida del template.',
              children: [
                {
                  name: 'layout/',
                  description: 'Layout base de pantallas.',
                  children: [
                    {
                      name: 'ScreenWrapper.tsx',
                      description: 'Superficie base con padding, safe area y ancho máximo.',
                    },
                  ],
                },
                {
                  name: 'ui/',
                  description: 'Kit de componentes reutilizables.',
                  children: [
                    { name: 'AppAvatar.tsx', description: 'Avatar circular con iniciales.' },
                    { name: 'AppBar.tsx', description: 'Barra superior con título, volver y tema.' },
                    { name: 'AppButton.tsx', description: 'Botón con variantes, icono y estado de carga.' },
                    { name: 'AppCard.tsx', description: 'Tarjeta plana con borde hairline e interacción.' },
                    { name: 'AppIconBox.tsx', description: 'Caja de icono con fondo atenuado.' },
                    { name: 'AppIconButton.tsx', description: 'Botón de icono cuadrado y accesible.' },
                    { name: 'AppTextField.tsx', description: 'Campo de texto con etiqueta, prefijo y error.' },
                    { name: 'CodeBlock.tsx', description: 'Bloque de código monoespaciado con etiqueta.' },
                    { name: 'ConfirmDialog.tsx', description: 'Diálogo de confirmación modal.' },
                    { name: 'EmptyView.tsx', description: 'Estado vacío con icono y acción opcional.' },
                    { name: 'ErrorView.tsx', description: 'Estado de error con mensaje y reintento.' },
                    { name: 'FwinitLogo.tsx', description: 'Marca ASCII de fwinit sin transformaciones.' },
                    { name: 'Hairline.tsx', description: 'Separador de un píxel con sangrías.' },
                    { name: 'LoadingOverlay.tsx', description: 'Scrim con indicador circular sobre un contenedor.' },
                    { name: 'NavRow.tsx', description: 'Fila de navegación con icono, título y subtítulo.' },
                    { name: 'Reveal.tsx', description: 'Animación de entrada que respeta reduce-motion.' },
                    { name: 'SectionHeader.tsx', description: 'Cabecera de sección en mayúsculas con subtítulo.' },
                    { name: 'SegmentedControl.tsx', description: 'Control segmentado genérico.' },
                    { name: 'SnackBar.tsx', description: 'Avisos temporales con tonos y proveedor.' },
                    { name: 'Spinner.tsx', description: 'Indicador circular animado.' },
                    { name: 'ThemeToggle.tsx', description: 'Selector compacto de tema claro, oscuro o sistema.' },
                  ],
                },
              ],
            },
            {
              name: 'data/',
              description: 'Datos estáticos de las pantallas Proyecto y Sistemas.',
              children: [
                {
                  name: 'design-systems.ts',
                  description: 'Catálogo de sistemas de diseño con nombre, acento y comando.',
                },
                {
                  name: 'project-tree.ts',
                  description: 'Árbol real del template, helpers y pasos de inicio.',
                },
              ],
            },
            {
              name: 'lib/',
              description: 'Tokens, tema y utilidades compartidas.',
              children: [
                { name: 'colors.ts', description: 'Paletas semántica clara y oscura y esquema Material 3.' },
                { name: 'elevation.ts', description: 'Grosor hairline y sombra superpuesta.' },
                { name: 'failures.ts', description: 'ApiFailure y mensajes de error en español.' },
                { name: 'index.ts', description: 'Exportaciones públicas de todos los tokens y hooks.' },
                { name: 'layout.ts', description: 'Ancho máximo, breakpoint y hook useIsDesktop.' },
                { name: 'motion.ts', description: 'Duraciones, easing y guard de movimiento reducido.' },
                { name: 'radius.ts', description: 'Radios de 8, 12, 16 y píldora.' },
                { name: 'spacing.ts', description: 'Escala de espaciado de 4 a 48.' },
                { name: 'theme.tsx', description: 'ThemeProvider persistido para sistema, claro y oscuro.' },
                { name: 'typography.ts', description: 'Roles tipográficos y fuente monoespaciada.' },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'app.json',
      description: 'Configuración de Expo: nombre, iconos, splash, tema y rutas tipadas.',
    },
    {
      name: 'eslint.config.js',
      description: 'Configuración de ESLint con eslint-config-expo.',
    },
    {
      name: 'package.json',
      description: 'Dependencias y scripts de Expo, lint y typecheck.',
    },
    {
      name: 'template.json',
      description: 'Metadatos del template para el CLI de fwinit.',
    },
    {
      name: 'tsconfig.json',
      description: 'TypeScript estricto con el alias @/ y los tipos de Expo.',
    },
    {
      name: 'README.md',
      description: 'Guía de instalación, scripts y estructura del template.',
    },
  ],
};

export const reactNativeProjectTree = renderProjectTree(reactNativeProjectTreeNode);

export const projectStartSteps = [
  {
    title: 'Instalar dependencias',
    command: 'npm install',
  },
  {
    title: 'Levantar Expo',
    command: 'npm start',
  },
  {
    title: 'Abrir en tu dispositivo',
    command: 'npm run android  ·  npm run ios  ·  npm run web',
  },
];
