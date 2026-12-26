# Template TAURI — dashboard administrativo

Dashboard administrativo de escritorio creado con **React 19 + Vite 7 +
Tauri 2 + TypeScript**, scaffoldado por **fwinit**. Es una plantilla inicial
que administra fwinit (stats + tabla de templates + configuración del API) y
sirve de base para tu propio dashboard.

Incluye cuatro vistas en el sidebar: **Dashboard** (stats, health del API y
tabla de templates), **Proyecto** (árbol real del template Tauri y pasos para
arrancar), **Sistemas** (catálogo de los ocho sistemas de diseño de fwinit con
su comando `fwinit design <id> mi-proyecto`) y **Configuración** (URL del API y
prueba de conexión).

Comparte el mismo sistema de diseño fwinit que los templates React Native y
Flutter: paleta semántica cálida con tema claro y oscuro, escala tipográfica,
espaciado, radios, hairlines y movimiento.

## Requisitos

- Node.js >= 22.12.0
- Rust (toolchain estable) para el runtime de escritorio: https://rustup.rs

## Arrancar

```bash
npm install
npm run tauri dev        # abre la ventana nativa (requiere Rust)
```

Para probar solo el frontend en el navegador (sin Tauri):

```bash
npm run dev              # http://localhost:1420
```

## Diseño compartido

Todos los tokens viven en `src/styles.css` como CSS custom properties:

- **Paleta semántica**: `--bg-base`, `--bg-elevated`, `--bg-inset`,
  `--bg-muted`, `--border`, `--border-strong`, `--accent`, `--accent-strong`,
  `--accent-soft`, `--on-accent`, `--text-primary`, `--text-muted`,
  `--text-faint`, `--success`, `--danger`, `--warning`, `--info`,
  `--overlay-shadow` y `--scrim`. Los valores claro/oscuro replican exactamente
  los de `templates/REACT-NATIVE/src/shared/lib/colors.ts` y
  `templates/FLUTTER/lib/core/theme/app_colors.dart`.
- **Tipografía**: roles `displayLarge`…`sectionLabel` con tamaño, peso,
  tracking y line-height propios (`--type-*`). La interfaz usa la fuente del
  sistema (sin imports de fuentes externas); el logo y el código usan la pila
  monoespaciada (`ui-monospace`, `SFMono-Regular`, `Menlo`, `Consolas`).
- **Escala**: espaciado `4/8/16/24/32/48`, radios `8/12/16/999`, hairline
  `1px`, movimiento `150/220/550ms` con `cubic-bezier(0.16, 1, 0.3, 1)` y
  respeto por `prefers-reduced-motion`.
- **Superficies**: las cards se separan con contraste y borde de 1px (sin
  sombra); la única sombra de overlay se reserva para el diálogo manual de
  bootstrap.

### Tema claro / oscuro / sistema

`src/lib/theme.tsx` expone `ThemeProvider` y `useTheme`. La preferencia
(`system`, `light` o `dark`) se guarda en `localStorage` con la clave
`fwinit:theme`; cuando es `system` se elimina la clave y el tema se resuelve
con `matchMedia('(prefers-color-scheme: dark)')`, escuchando cambios del
sistema. Para preferencias explícitas se setea `data-theme` en
`document.documentElement`; para `system` la media query de CSS resuelve el
tema.

`index.html` incluye un script inline mínimo antes del primer pintado que lee
`fwinit:theme` y `matchMedia` para pintar el fondo correcto (`#FFF7F6` claro /
`#191110` oscuro) y evitar un flash del tema equivocado. El `ThemeToggle`
compacto de tres vías (Monitor/Sun/Moon) vive en el footer del sidebar y en
la navegación móvil (< 900px).

## Arquitectura heredada (el trío que no se toca)

| Archivo | Rol |
|---|---|
| `src/lib/api-config.ts` | Resolución de la URL del API (dev / localStorage / manual) + `fetchBootstrap` |
| `src/lib/fetch.ts` | `crossFetch`: en Tauri va a Rust (`invoke("http_request")`, sin CORS); en web usa `fetch` nativo |
| `src/context/AppBootstrap.tsx` | Splash → resuelve bootstrap → pantalla manual de URL si no hay conexión |

El comando Rust detrás de `crossFetch` vive en `src-tauri/src/http_client.rs`
(reqwest con pooling y timeouts), expuesto en `lib.rs`.

## Estructura

```
src/
├── context/AppBootstrap.tsx   # Bootstrap de configuración (splash + manual)
├── lib/
│   ├── api-config.ts          # URL del API + bootstrap + health check
│   ├── fetch.ts               # crossFetch (Tauri nativo / web)
│   └── theme.tsx              # ThemeProvider/useTheme (fwinit:theme)
├── components/
│   ├── common/
│   │   ├── FwinitLogo.tsx     # Wordmark ASCII con ajuste automático de ancho
│   │   ├── StatCard.tsx       # Card de métrica del dashboard
│   │   ├── ThemeToggle.tsx    # Selector de tema sistema/claro/oscuro
│   │   ├── Spinner.tsx        # Spinner de carga con token accent
│   │   └── SnackBar.tsx       # Provider + snackbar flotante auto-dismiss
│   └── layout/                # Sidebar + Topbar (nav móvil incluida)
├── pages/
│   ├── Dashboard.tsx          # Stats + tabla de templates de fwinit
│   ├── Proyecto.tsx           # Árbol del proyecto Tauri + pasos para arrancar
│   ├── Sistemas.tsx           # Sistemas de diseño + comando fwinit design
│   └── Settings.tsx           # Editar URL del API + probar conexión
├── data/
│   ├── templates.ts           # Catálogo de templates (ejemplo estático)
│   ├── project-tree.ts        # Árbol real del template, helper y pasos
│   └── design-systems.ts      # Los 8 sistemas de diseño, acento y comando
├── App.tsx                    # Layout + navegación por vistas (sin router)
├── main.tsx                   # monta ThemeProvider → SnackBar → AppBootstrap → App
└── styles.css                 # Tokens fwinit + estilos de componentes
src-tauri/
├── src/
│   ├── lib.rs                 # Comando http_request + entry point
│   ├── http_client.rs         # Cliente reqwest (pooling, timeout)
│   └── main.rs
├── capabilities/default.json
├── tauri.conf.json            # Ventana + build (devUrl 1420)
└── Cargo.toml                 # tauri 2 + reqwest (rustls)
```

## Conectar a tu API

1. En dev la app usa `http://localhost:3000/api/v1` (o `VITE_API_URL` en `.env`).
2. En producción la URL se guarda en `localStorage` y se pide manualmente la
   primera vez (`AppBootstrap`).
3. El endpoint `/health` de tu backend habilita la card "API health" del
   dashboard y el botón "Probar conexión" de Configuración.

## Empaquetar (instaladores)

El `bundle` viene desactivado a propósito: `tauri dev` y el build del
frontend no necesitan iconos, pero los instaladores sí. Cuando quieras:

```bash
# 1. Generá src-tauri/icons/ desde una imagen (ej. public/icon.png)
npx tauri icon public/icon.png

# 2. Activá el bundle en src-tauri/tauri.conf.json (bundle.active = true)

# 3. Armá los instaladores
npm run tauri build
```

Salida: instaladores nativos (deb/rpm/msi/dmg según la plataforma).

## Personalizar

- **Marca y tema**: editá los tokens semánticos en `:root` y en
  `:root[data-theme="dark"]` / la media query de `src/styles.css`. Mantené los
  tres bloques alineados con los tokens de RN y Flutter.
- **Vistas**: agregá una página en `src/pages/` y un ítem en
  `src/components/layout/Sidebar.tsx` (la misma lista alimenta la navegación
  móvil del Topbar) + el switch de `src/App.tsx`.
- **Datos**: `src/data/templates.ts`, `src/data/project-tree.ts` y
  `src/data/design-systems.ts` son estáticos — conectá tu API cuando quieras
  (tenés `crossFetch` y la URL ya resuelta en `api-config.ts`).
