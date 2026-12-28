---
name: create-design-system
description: "Trigger: create-design-system, crear sistema de diseño, design system del proyecto, sistema de diseño del proyecto, generar galería de diseño. Reads the real design already built in an existing Astro, Tauri, React Native or Flutter project and writes or updates its self-contained design system gallery at design/design-system/<slug>/index.html plus design.json."
license: Apache-2.0
metadata:
  author: "orlandotellez"
  version: "1.0"
---

## Activation Contract

Run when invoked via `/create-design-system [slug]` in an existing project built with Astro, Tauri, React Native or Flutter. The skill reads the real design that is already implemented in the codebase and writes or updates the project's design system gallery under `design/design-system/<slug>/`.

The optional argument is a slug hint. It must match `[a-z0-9-]+`; when absent, derive the slug from the project name normalized to kebab-case.

## Hard Rules

- **Detect the stack and read the real design sources before writing.** Never generate a gallery from memory or generic presets:
  - Astro / Tauri: CSS custom properties and tokens, global/theme CSS, Tailwind config, design tokens files, component styles.
  - Flutter: `ThemeData`, `ColorScheme`, `TextTheme`, theme files under `lib/`, and widgets.
  - React Native: theme/tokens files, `StyleSheet` definitions, navigation theme.
  - Always also read `specs/frontend/02-design.md` (or an equivalent design spec) when present, for intent and naming.
- **Every documented value MUST be traceable to a real project file.** Cite the source file next to the section or table (for example `src/styles/tokens.css`, `lib/app/theme.dart`, `tailwind.config.mjs`). Never invent colors, sizes, fonts, radii or shadows. Omit sections the project does not have and state plainly that they are omitted.
- **Output EXACTLY two files:** `design/design-system/<slug>/index.html` and `design/design-system/<slug>/design.json`. Nothing else is written by this skill.
- **`slug` matches `[a-z0-9-]+`.** Use the argument when given (normalized if needed), otherwise the project name normalized to kebab-case.
- **`index.html` is one self-contained page:**
  - Inline `<style>` and `<script>`. Zero external network requests: no CDN CSS/JS, no web fonts, no remote images. Use system font stacks.
  - **Topbar (every width)**: sticky; brand block on the left (rounded mark + title, subtitle optional) with `min-width: 0` and ellipsis/clamp on the title, and a compact theme control on the right (segmented pill or sun/moon buttons, touch target ≥ 40px). The title must never collide with or slide under the theme control. Honors `prefers-color-scheme` and persists the choice (for example in `localStorage`).
  - **Navigation (responsive)**: desktop (≥ 861px) = sticky left "En esta página" TOC. Mobile (≤ 860px) = that TOC becomes a **single horizontal scrollable pill bar right under the topbar** (sticky, `display: flex; gap: 8px; overflow-x: auto; white-space: nowrap;`, each pill `flex: 0 0 auto`, `-webkit-overflow-scrolling: touch`), with the active pill highlighted; never a wrapped multi-line cloud of links and never pushing content off screen.
  - **Mobile adaptation (mandatory)**: fully usable at 360–430px wide with zero horizontal page overflow. Single-column grids (or `auto-fit`/`minmax`), wide tables/token sheets/code scroll inside their own `overflow-x: auto` wrapper, component demos stack, headings use `clamp()` and wrap, buttons/chips/controls have ≥ 40–44px touch height, images/SVGs `max-width: 100%`, `<meta name="viewport" content="width=device-width, initial-scale=1">` present, and no fixed width wider than the viewport.
  - Component/variant grids and demos adapt with `grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr))` (or one column) instead of fixed desktop columns.
  - Live component examples built from the project's real tokens, not hardcoded mock colors.
  - Each section references the source files it documents.
  - Sections (include only the ones the project actually has or enables):
    - 01 Sistema — light/dark color roles plus tokens table
    - 02 Tipografía — scale with token/size/line/weight plus a sample
    - 03 Espaciado, radios y elevación
    - 04 Botones e iconos
    - 05 Campos y filtros
    - 06 Controles — chips, switches, steppers, tabs, segmented
    - 07 Tarjetas
    - 08 Listas y filas
    - 09 Métricas y progreso
    - 10 Navegación — real topbar/sidebar/tabs/bottom nav
    - 11 Feedback — badges, alerts, toasts, dialogs/sheets
    - 12 Componentes y pantallas del proyecto — real shells/screens
- **`design.json` has this exact shape:**

```json
{
  "title": "<Nombre del sistema> · Galería de componentes",
  "brief": "<one sentence>",
  "artboards": [
    {
      "file": "index.html",
      "title": "<...>",
      "width": 1440,
      "height": 900
    }
  ]
}
```

- **Existing `design/design-system/`:** (a legacy root `design-system/` folder is still read as fallback when `design/design-system/` has no system yet; always write under `design/design-system/`)
  - If exactly one system folder exists with `index.html`, update it in place, keeping its slug, and NEVER touch `dashboard/`.
  - If several system folders exist, ask which one to update or whether to create a new slug.
  - If none exist, create the new slug.
  - Never delete downloaded dashboards. Confirm with the user before overwriting a different unrelated slug.
- **Only write under `design/design-system/<slug>/`.** Never modify application source code, configs, specs or tests.
- **Write artifacts in the project's language.** English repo → English; Spanish repo → neutral Spanish.
- **Diseñar con el Studio (MCP `fwinit-studio`) es otra tarea:** antes de crear, revisar o modificar un diseño con el MCP, llamá a `studio_context`; si el proyecto tiene un sistema instalado (`design/design-system/<id>/index.html`, `projectSystems`), usá ese sistema (`recommendedSystem` o uno de `projectSystems`) y nunca elijas el sistema de diseño por criterio estético ni uses uno no instalado; si no hay diseño, pedile al usuario que lo cree en Studio (Nuevo diseño) eligiendo un sistema instalado. Después leé la galería completa del sistema de diseño activo con `read_design_system_gallery` (`design/design-system/<slug>/index.html`, HTML íntegro sin truncar) — es obligatorio y `write_design` rechaza el guardado si el sistema no está instalado en el proyecto o hasta esa lectura — y mirá las imágenes de referencia del shell del sistema (sidebar de escritorio y navegación móvil): `studio_context` ya las devuelve como bloques `image` y verlas ahí cuenta como vistas en la sesión; `read_design_system_reference` sirve para volver a leerlas — es obligatorio y `write_design` rechaza el guardado hasta que esta sesión las vea todas cuando el proyecto las tiene —, construí mobile-first y verificá a 390, 820 y 1440 px. Cuando el contrato de la galería necesita `@media` o JS reales (sidebar sticky, menú hamburguesa con `dialog`, bottom nav + FAB) los bloques no alcanzan: nunca sustituyas el contrato en silencio; guardá el diseño como HTML autocontenido con `document.html` (CSS/JS inline) y `write_design` lo escribe tal cual en `design/<slug>/index.html` con un `design.json` mínimo `{ title, html: true }` (gatea igual que los diseños de bloques).
- **Review before reporting:** `index.html` parses as HTML, contains no external URLs, `design.json.artboards[0].file` is `index.html`, and `design/design-system/<slug>/dashboard/` (if it existed) is untouched.
- **Mobile self-check before finishing:** confirm the generated CSS really covers ≤ 860px: header on one line with title truncating instead of overlapping the theme control, TOC as a horizontal scrollable pill row under the header, stacked/single-column sections, internal scroll for wide tables, and no horizontal body overflow at 360px.

## Decision Gates

| Situation | Action |
|-----------|--------|
| No tokens or theme values found anywhere in the project | Stop and tell the user. Ask whether to document the raw styles as they are or run `/create-specs` first to define the design system |
| Several folders in `design/design-system/` | Ask which existing slug to update or whether to create a new one |
| Project has both light and dark themes | Document both role sets and wire the toggle to real token values |
| Project has a single theme only | Document that theme and say plainly that no alternate theme exists |
| Slug argument is unclear or invalid | Normalize to `[a-z0-9-]+` when obvious; otherwise ask for the desired slug |

## Execution Steps

1. **Inspect the stack.** Identify Astro, Tauri, React Native or Flutter from project markers (`package.json`, `tauri.conf.json`, `app.json`, `pubspec.yaml`, `lib/`). Locate `specs/frontend/02-design.md` or equivalent when present.
2. **Extract tokens from real files.** Read the theme, token, config, style and component sources for the detected stack. Record every value with its source path. Omit missing categories instead of filling defaults.
3. **Plan sections.** Keep only the 01–12 sections the project has or enables, and map each one to the source files it documents.
4. **Write `index.html` and `design.json`.** Build the self-contained gallery using the extracted values and real component examples, with the responsive header/nav/mobile contract (desktop sticky TOC + mobile horizontal pill bar, auto-fit/single-column grids, `clamp()` type, internal scroll for tables). Create `design/design-system/<slug>/` if needed.
5. **Verify.** Confirm the HTML parses, has no external URLs, `design.json.artboards[0].file` equals `index.html`, any existing `dashboard/` directory is unchanged, and the mobile rules (≤ 860px) and viewport meta are present with no fixed-width overflow at 360px.
6. **Report.** List created or updated paths, sections covered, source files read, and how to view the result.

## Output Contract

- Report created or updated paths: `design/design-system/<slug>/index.html` and `design/design-system/<slug>/design.json`.
- List the sections covered and any sections omitted because the project does not have them.
- List the real source files read, with the tokens or components derived from each.
- State how to view the gallery: run `fwinit studio` and open the **Design** tab, where the project's own design system appears as "Este proyecto".
