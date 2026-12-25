# fwinit · App React Native (Expo 58)

App móvil inicial de **fwinit** hecha con **React Native**, **Expo SDK 58**, **Expo Router** y **TypeScript** (funciona con npm, pnpm o bun).

Sirve como template base y como guía dentro de la app: muestra un resumen de qué es fwinit, el árbol real de este proyecto y los sistemas de diseño disponibles para instalar.

## Qué incluye

- **Inicio**: identidad de fwinit con su logo ASCII, resumen, datos rápidos, comandos de instalación con selector de package manager, ejemplos de comandos y links a GitHub/npm.
- **Proyecto**: árbol real del template React Native, pasos para arrancar y ayuda del script `reset-project`.
- **Sistemas**: listado de los 8 sistemas de diseño disponibles (`md3`, `hig`, `skillset`, `skeleton`, `pastel`, `console`, `fluent`, `cajora`) con su comando `fwinit design`.
- Tema claro y oscuro con toggle manual (y opción de seguir al sistema) usando la paleta semántica de fwinit (`src/shared/lib/colors.ts`), idéntica a la del template Flutter. En web la preferencia se guarda en `localStorage`.
- Diseño compartido con el template Flutter: mismos tokens de color, escala tipográfica (`displayLarge` a `sectionLabel`), espaciado, radios, hairline, movimiento y geometría de componentes.
- Navegación responsive: barra lateral fija a la izquierda en escritorio (`>= 900px`, 248px, `bgElevated` con hairline) y tabs inferiores de 64px en mobile (`bgElevated`, indicador `accentSoft`, radio 12), con header compacto arriba.
- Layout responsive sin mediciones JS: contenido centrado con ancho máximo y tarjetas en grilla con `flex-wrap` (2/4 columnas en datos, 1/2/3 en sistemas, dos columnas en proyecto).
- Componentes reutilizables (`ScreenWrapper`, `AppButton`, `AppCard`, `AppIconBox`, `SectionHeader`, `Hairline`, `SegmentedControl`, `CodeBlock`, `FwinitLogo`, `ThemeToggle`).

## Requisitos

- Node.js 20 o superior (recomendado 22+).
- npm, pnpm o bun.
- Expo Go en tu teléfono, un emulador/simulador Android/iOS o un navegador para web.
- Para builds nativas (development build / EAS) se necesita Android Studio o Xcode según la plataforma.

## Instalación

```bash
npm install
# o
pnpm install
# o
bun install
```

## Ejecutar la app

```bash
npm start
# o
npm run dev
```

Desde la terminal de Expo podés escanear el QR con Expo Go o presionar:

- `a` para Android.
- `i` para iOS.
- `w` para web.

También hay scripts directos:

```bash
npm run android
npm run ios
npm run web
```

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm start` / `npm run dev` | Levanta Expo en modo desarrollo. |
| `npm run android` | Levanta y abre en Android. |
| `npm run ios` | Levanta y abre en iOS. |
| `npm run web` | Levanta y abre en web. |
| `npm run lint` | Corre ESLint con `eslint-config-expo`. |
| `npm run typecheck` | Valida TypeScript con `tsc --noEmit`. |
| `npm run reset-project` | Mueve (o borra) `app/` y crea una app vacía con un `index.tsx` mínimo. |

## Estructura

```text
app/
├── _layout.tsx          # Layout raíz: ThemeProvider, SafeArea, StatusBar y Stack
├── +html.tsx            # Documento HTML web (tema inicial y fondo sin flash)
├── +not-found.tsx       # Pantalla 404
└── (tabs)/
    ├── _layout.tsx      # Navegación: sidebar en escritorio y tabs abajo en mobile
    ├── index.tsx        # Resumen de fwinit e instalación
    ├── project.tsx      # Árbol del proyecto y pasos para arrancar
    └── systems.tsx      # Sistemas de diseño disponibles
src/shared/
├── components/
│   ├── layout/ScreenWrapper.tsx
│   └── ui/
│       ├── AppButton.tsx
│       ├── AppCard.tsx
│       ├── AppIconBox.tsx
│       ├── CodeBlock.tsx
│       ├── FwinitLogo.tsx
│       ├── Hairline.tsx
│       ├── SectionHeader.tsx
│       ├── SegmentedControl.tsx
│       └── ThemeToggle.tsx
├── data/
│   ├── design-systems.ts
│   ├── fwinit.ts
│   └── project-tree.ts
├── lib/
│   ├── colors.ts        # Paletas semántica (light/dark) y esquema Material 3
│   ├── theme.tsx        # ThemeProvider: sistema, claro y oscuro
│   ├── layout.ts        # Ancho máximo, breakpoint y hook useIsDesktop
│   ├── spacing.ts       # 4 / 8 / 16 / 24 / 32 / 48
│   ├── radius.ts        # 8 / 12 / 16 / pill
│   ├── typography.ts    # Roles displayLarge..sectionLabel
│   ├── motion.ts        # Duraciones, curva y reduce-motion
│   ├── elevation.ts     # Hairline y sombra de overlay
│   └── index.ts
└── types/
    └── index.ts
assets/images/           # Iconos, splash y assets de Expo
scripts/reset-project.js # Script de reset
```

## Personalizar

- **Branding y colores**: `src/shared/lib/colors.ts` y `src/shared/lib/theme.tsx`.
- **Sistema de diseño**: `src/shared/lib/typography.ts`, `spacing.ts`, `radius.ts`, `motion.ts` y `elevation.ts` replican `templates/FLUTTER/lib/core/theme`; los componentes de `src/shared/components/ui` replican la geometría de `templates/FLUTTER/lib/core/widgets`.
- **Logo ASCII**: `src/shared/components/ui/FwinitLogo.tsx`.
- **Contenido de la guía**: `src/shared/data/fwinit.ts`, `src/shared/data/design-systems.ts` y `src/shared/data/project-tree.ts`.
- **Nombre, slug y scheme**: en `app.json` (el CLI de fwinit los actualiza al crear el proyecto).

## Versiones principales

- Expo SDK `~58.1.5`
- React `19.3.0`
- React Native `0.88.2`
- Expo Router `~58.1.2`
- TypeScript `~6.0.3`

Las versiones de los módulos nativos se mantienen alineadas con el SDK de Expo mediante `expo install --check`.
