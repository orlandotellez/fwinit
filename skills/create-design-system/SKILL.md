---
name: create-design-system
description: "Trigger: create-design-system, crear sistema de diseño, design system del proyecto, sistema de diseño del proyecto, generar galería de diseño. Reads the real design already built in an existing Astro, Tauri, React Native or Flutter project and writes or updates its self-contained design system gallery at design-system/<slug>/index.html plus design.json."
license: Apache-2.0
metadata:
  author: "orlandotellez"
  version: "1.0"
---

## Activation Contract

Run when invoked via `/create-design-system [slug]` in an existing project built with Astro, Tauri, React Native or Flutter. The skill reads the real design that is already implemented in the codebase and writes or updates the project's design system gallery under `design-system/<slug>/`.

The optional argument is a slug hint. It must match `[a-z0-9-]+`; when absent, derive the slug from the project name normalized to kebab-case.

## Hard Rules

- **Detect the stack and read the real design sources before writing.** Never generate a gallery from memory or generic presets:
  - Astro / Tauri: CSS custom properties and tokens, global/theme CSS, Tailwind config, design tokens files, component styles.
  - Flutter: `ThemeData`, `ColorScheme`, `TextTheme`, theme files under `lib/`, and widgets.
  - React Native: theme/tokens files, `StyleSheet` definitions, navigation theme.
  - Always also read `specs/frontend/02-design.md` (or an equivalent design spec) when present, for intent and naming.
- **Every documented value MUST be traceable to a real project file.** Cite the source file next to the section or table (for example `src/styles/tokens.css`, `lib/app/theme.dart`, `tailwind.config.mjs`). Never invent colors, sizes, fonts, radii or shadows. Omit sections the project does not have and state plainly that they are omitted.
- **Output EXACTLY two files:** `design-system/<slug>/index.html` and `design-system/<slug>/design.json`. Nothing else is written by this skill.
- **`slug` matches `[a-z0-9-]+`.** Use the argument when given (normalized if needed), otherwise the project name normalized to kebab-case.
- **`index.html` is one self-contained page:**
  - Inline `<style>` and `<script>`. Zero external network requests: no CDN CSS/JS, no web fonts, no remote images. Use system font stacks.
  - Sticky topbar with brand and a light/dark toggle that honors `prefers-color-scheme` and persists the choice (for example in `localStorage`).
  - Sticky "En esta página" table of contents.
  - Responsive layout.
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

- **Existing `design-system/`:**
  - If exactly one system folder exists with `index.html`, update it in place, keeping its slug, and NEVER touch `dashboard/`.
  - If several system folders exist, ask which one to update or whether to create a new slug.
  - If none exist, create the new slug.
  - Never delete downloaded dashboards. Confirm with the user before overwriting a different unrelated slug.
- **Only write under `design-system/<slug>/`.** Never modify application source code, configs, specs or tests.
- **Write artifacts in the project's language.** English repo → English; Spanish repo → neutral Spanish.
- **Review before reporting:** `index.html` parses as HTML, contains no external URLs, `design.json.artboards[0].file` is `index.html`, and `design-system/<slug>/dashboard/` (if it existed) is untouched.

## Decision Gates

| Situation | Action |
|-----------|--------|
| No tokens or theme values found anywhere in the project | Stop and tell the user. Ask whether to document the raw styles as they are or run `/create-specs` first to define the design system |
| Several folders in `design-system/` | Ask which existing slug to update or whether to create a new one |
| Project has both light and dark themes | Document both role sets and wire the toggle to real token values |
| Project has a single theme only | Document that theme and say plainly that no alternate theme exists |
| Slug argument is unclear or invalid | Normalize to `[a-z0-9-]+` when obvious; otherwise ask for the desired slug |

## Execution Steps

1. **Inspect the stack.** Identify Astro, Tauri, React Native or Flutter from project markers (`package.json`, `tauri.conf.json`, `app.json`, `pubspec.yaml`, `lib/`). Locate `specs/frontend/02-design.md` or equivalent when present.
2. **Extract tokens from real files.** Read the theme, token, config, style and component sources for the detected stack. Record every value with its source path. Omit missing categories instead of filling defaults.
3. **Plan sections.** Keep only the 01–12 sections the project has or enables, and map each one to the source files it documents.
4. **Write `index.html` and `design.json`.** Build the self-contained gallery using the extracted values and real component examples. Create `design-system/<slug>/` if needed.
5. **Verify.** Confirm the HTML parses, has no external URLs, `design.json.artboards[0].file` equals `index.html`, and any existing `dashboard/` directory is unchanged.
6. **Report.** List created or updated paths, sections covered, source files read, and how to view the result.

## Output Contract

- Report created or updated paths: `design-system/<slug>/index.html` and `design-system/<slug>/design.json`.
- List the sections covered and any sections omitted because the project does not have them.
- List the real source files read, with the tokens or components derived from each.
- State how to view the gallery: run `fwinit studio` and open the **Design** tab, where the project's own design system appears as "Este proyecto".
