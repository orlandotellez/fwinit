# fwinit · App React Native (Expo 58)

App móvil de **fwinit** hecha con **React Native**, **Expo SDK 58**, **Expo Router** y **TypeScript** (funciona con npm, pnpm o bun).

Es el mismo producto que el template **FLUTTER**: inicio de sesión con guard de ruta, shell con navegación (Inicio, Publicaciones, Proyecto, Sistemas, Perfil), contador, galería de componentes, publicaciones con detalle, perfil con tema persistido y 404, sobre los mismos tokens de diseño, más las páginas guía de fwinit (árbol del proyecto y sistemas de diseño).

## Qué incluye

- **Login** (`/login`): formulario validado (correo y contraseña, precargado `demo@example.com` / `password`), estado de carga de 600 ms y redirección al inicio. La sesión es en memoria (como en Flutter, sin backend real).
- **Inicio**: bienvenida con el logo ASCII, resumen del sistema de diseño y tarjeta "Ejemplos" con accesos a Contador y Componentes.
- **Proyecto**: árbol de carpetas real del template renderizado con conectores ASCII y pasos para arrancar (incluye el script `reset-project`).
- **Sistemas**: los 8 sistemas de diseño incluidos (`md3`, `hig`, `skillset`, `skeleton`, `pastel`, `console`, `fluent`, `cajora`) con su comando `fwinit design <id> mi-proyecto`.
- **Contador**: valor grande en `accent`, texto con pluralización en español y botones de icono Decrementar / Reiniciar / Incrementar.
- **Componentes**: galería viva de Marca, Fundamentos, Color, Tipografía, Espaciado y radios, Movimiento, Estados, Botones, Entradas, Retroalimentación y Visualización de datos.
- **Publicaciones**: lista desde `https://jsonplaceholder.typicode.com/posts` ordenada por id descendente, con estados de carga, error con reintento, vacío y pull-to-refresh; cada ítem abre **Detalle** (`/posts/:id`).
- **Perfil**: tarjeta de cuenta, selector de tema Sistema / Claro / Oscuro persistido, notificaciones (demo), Acerca de y Cerrar sesión con diálogo de confirmación.
- **Tema visible desde el shell**: toggle compacto en el pie del sidebar (escritorio) y en el AppBar de cada pantalla en mobile; el tema también se elige desde Perfil.
- **Tema claro y oscuro** con la misma paleta semántica que Flutter (`#FFF7F6` / `#191110`), persistido con AsyncStorage en nativo y `localStorage` en web.
- **Navegación responsive y persistente**: barra inferior de 64 px en mobile y sidebar de 248 px a la izquierda en pantallas `>= 900px`, con los mismos tokens, hairlines e indicador `accentSoft` que el template Flutter. Sidebar y bottom nav siguen visibles al entrar a Contador, Componentes, Proyecto, Sistemas y al detalle de una publicación (todas cuelgan del grupo `(tabs)`).
- **Sistema de diseño compartido**: paleta semántica, 16 roles tipográficos (`displayLarge` a `sectionLabel`), espaciado 4/8/16/24/32/48, radios 8/12/16/pill, hairline de 1 px y tokens de movimiento (150/220/550 ms, `cubic-bezier(0.16, 1, 0.3, 1)`) con respeto a reduce-motion.
- **Kit de componentes**: `AppBar`, `AppButton`, `AppCard`, `AppIconBox`, `AppIconButton`, `AppTextField`, `AppAvatar`, `ConfirmDialog`, `SnackBar`, `EmptyView`, `ErrorView`, `LoadingOverlay`, `Reveal`, `NavRow`, `SectionHeader`, `Hairline`, `SegmentedControl`, `Spinner`, `CodeBlock`, `FwinitLogo`, `ThemeToggle` y `ScreenWrapper`.
- El texto de la interfaz está en español, con las mismas cadenas que `templates/FLUTTER/lib/l10n/arb/app_es.arb`.

## Requisitos

- Node.js 20 o superior (recomendado 22+).
- npm, pnpm o bun.
- Expo Go en tu teléfono, un emulador/simulador Android/iOS o un navegador para web.
- Para builds nativas (development build / EAS) se necesita Android Studio o Xcode según la plataforma.
- Conexión a internet para la lista de publicaciones (jsonplaceholder).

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
├── _layout.tsx          # Raíz: ThemeProvider, AuthProvider, SnackBarProvider, guard y Stack
├── +html.tsx            # Documento HTML web (tema inicial y fondo sin flash)
├── +not-found.tsx       # Página no encontrada
├── login.tsx            # Inicio de sesión
└── (tabs)/
    ├── _layout.tsx      # Shell persistente: bottom nav en mobile y sidebar en escritorio
    ├── index.tsx        # Inicio
    ├── counter.tsx      # Contador
    ├── components.tsx   # Galería de componentes
    ├── proyecto.tsx     # Árbol del proyecto
    ├── sistemas.tsx     # Sistemas de diseño y comando fwinit
    ├── profile.tsx      # Perfil
    └── posts/
        ├── index.tsx    # Publicaciones
        └── [id].tsx     # Detalle de publicación
src/
├── features/
│   ├── auth/AuthContext.tsx
│   └── posts/posts.ts
└── shared/
    ├── components/
    │   ├── layout/ScreenWrapper.tsx
    │   └── ui/          # Kit de componentes (AppBar, AppButton, AppCard, ...)
    ├── data/
    │   ├── design-systems.ts   # 8 sistemas y comando fwinit design <id>
    │   └── project-tree.ts     # Árbol real del template
    └── lib/
        ├── colors.ts    # Paletas semántica (light/dark) y esquema Material 3
        ├── theme.tsx    # ThemeProvider: sistema, claro y oscuro (persistido)
        ├── failures.ts  # ApiFailure y mensajes de error en español
        ├── layout.ts    # Ancho máximo, breakpoint y hook useIsDesktop
        ├── typography.ts
        ├── spacing.ts
        ├── radius.ts
        ├── motion.ts
        ├── elevation.ts
        └── index.ts
assets/images/           # Iconos, splash y assets de Expo
scripts/reset-project.js # Script de reset
```

## Personalizar

- **Branding y colores**: `src/shared/lib/colors.ts` y `src/shared/lib/theme.tsx`.
- **Sistema de diseño**: `src/shared/lib/typography.ts`, `spacing.ts`, `radius.ts`, `motion.ts` y `elevation.ts` replican `templates/FLUTTER/lib/core/theme`; los componentes de `src/shared/components/ui` replican la geometría de `templates/FLUTTER/lib/core/widgets`.
- **Logo ASCII**: `src/shared/components/ui/FwinitLogo.tsx`.
- **API de publicaciones**: `src/features/posts/posts.ts` (base `https://jsonplaceholder.typicode.com`, timeout 15 s y validación de forma).
- **Autenticación**: `src/features/auth/AuthContext.tsx` (en memoria; reemplazalo por tu backend).
- **Nombre, slug y scheme**: en `app.json` (el CLI de fwinit los actualiza al crear el proyecto).

## Versiones principales

- Expo SDK `~58.1.5`
- React `19.3.0`
- React Native `0.88.2`
- Expo Router `~58.1.2`
- TypeScript `~6.0.3`
- AsyncStorage `2.2.0`

Las versiones de los módulos nativos se mantienen alineadas con el SDK de Expo mediante `expo install --check`.
