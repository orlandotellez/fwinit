# Landing de fwinit — Material Design 3

Landing oficial de **fwinit**, construida con Astro 7 y el sistema de diseño **Material
Design 3** tal como está implementado en `material-web/` (galería MD3, dashboards MD3 y
las paletas de `material-web/index.html`). Estática, sin runtime de framework, con tema
claro y oscuro completos, siete temas de color de marca y contenido que sólo describe lo
que el repo ya implementa.

## Requisitos

- Node.js >= 22.12.0
- `PUBLIC_SITE_URL` definida (el build falla sin ella, a propósito)

## Arrancar

```bash
cp .env.example .env    # ajustá PUBLIC_SITE_URL
npm install
npm run dev             # http://localhost:4321
```

```bash
npm run check           # astro check (tipos + plantillas)
PUBLIC_SITE_URL=https://tu-dominio.example npm run build
npm run preview
```

## Variables de entorno

| Variable | Obligatoria | Uso |
|---|---|---|
| `PUBLIC_SITE_URL` | sí | Canonical, tags OG y `sitemap.xml`. Sin ella el build aborta. |
| `PUBLIC_SITE_DESCRIPTION` | no | Respaldo de `<meta name="description">`. |
| `PUBLIC_GITHUB_REPO` | no | Repo del header y del footer. Default: `orlandotellez/fwinit`. |

## Estructura

```
src/
├── styles/
│   ├── tokens.css       # roles de color MD3 + 7 paletas en claro/oscuro, formas,
│   │                    # elevación, movimiento y escala tipográfica
│   ├── base.css         # reset, tipografía, layout, botones, cards, chips, tabs,
│   │                    # code blocks, accordion
│   └── utilities.css    # skip-link, reveal, pills, helpers
├── layouts/Layout.astro  # head, boot anti-flash de tema y color, SEO/OG, skip-link
├── components/
│   ├── Header.astro      # top app bar fija de 72px, nav centrada, selector de color,
│   │                     # toggle de tema, CTA, panel móvil
│   ├── Footer.astro      # marca + tres columnas de links + barra legal
│   ├── ThemeToggle.astro # único escritor de data-theme
│   ├── TerminalPanel.astro # momento de producto: demo animada de la CLI + árbol
│   ├── InstallTabs.astro # tabs ARIA de package manager (sincronizadas + persistidas)
│   ├── CodeBlock.astro   # label + copiar + overflow interno
│   ├── TemplateCard.astro# tarjeta de entidad compartida por las 8 plantillas
│   ├── DashboardCard.astro # tarjeta de dashboard del catálogo /plantillas
│   ├── SectionHead.astro # eyebrow + H2 + lede
│   └── Faq.astro         # accordion exclusivo con aria-expanded
├── sections/             # hero · strip de stacks · value props (texto + 2 cards)
│                         # stats (2 tarjetas con número real) · plantillas · comandos
│                         # skills · pasos · flujo · FAQ · CTA final
├── data/                 # datos reales: plantillas, dashboards, skills, sitio,
│                         # paletas de marca y versión
├── lib/github.ts         # estrellas resueltas en build (con fallback)
├── scripts/main.ts       # un solo entry, listeners delegados
└── pages/
    ├── index.astro       # composición de secciones + JSON-LD
    ├── plantillas.astro  # catálogo de 56 dashboards con filtros y URL params
    ├── robots.txt.ts     # generado en build
    └── sitemap.xml.ts    # generado en build
public/
└── templates/<sys>/<app>.webp # capturas 1200×750 de cada dashboard
```

## Catálogo de dashboards (`/plantillas`)

La ruta `/plantillas` lista los 56 dashboards de `material-web/dashboards/`: 7 sistemas de
diseño (`md3`, `hig`, `skillset`, `skeleton`, `pastel`, `console`, `fluent`) × 8 apps
(`barberia`, `inventario`, `pos`, `agenda`, `restaurante`, `finanzas`, `rrhh`, `crm`).

- Los nombres, taglines y descripciones de `src/data/dashboards.ts` salen de
  `material-web/index.html`.
- Cada tarjeta muestra la captura `public/templates/<sys>/<app>.webp` (1200×750, lazy-loaded),
  el badge del sistema, la app, la descripción, el comando
  `fwinit <sys> <app> mi-<app>` con botón de copiar y el link a la carpeta demo en GitHub.
- Los filtros por sistema de diseño y por app se combinan, actualizan el conteo en vivo con
  `aria-pressed` / `role=status` y se sincronizan con los parámetros `sistema` y `app` de la URL.
- El nav del header y el menú móvil enlazan a `/plantillas` y vuelven a `/#...` desde esa
  página; el sitemap incluye la ruta y la sección `#plantillas` del inicio enlaza al catálogo.

## Composición

La estructura sigue la referencia de landing SaaS que pidió el usuario —hero con CTA y
panel de producto; franja de stacks; bloque de texto + dos tarjetas; dos tarjetas grandes
con número real; secciones con título centrado— resuelta con componentes MD3: superficies
tonales (`surface-container-*`), tarjetas con borde `outline-variant` y elevación al
hover, chips de filtro, pills y botones filled/tonal/outlined con state layers.

## De dónde sale el contenido

Nada de lo que se muestra es inventado:

- **Versión**: se lee de `../cli/package.json` en build (`src/data/site.ts`).
- **Plantillas**: `cli/src/templates.ts` + el `template.json` y el `package.json` /
  `pubspec.yaml` de cada `templates/<FOLDER>/`.
- **Comandos y flags**: `cli/src/index.ts` (comandos y opciones reales).
- **Skills**: `cli/src/agent-bundle.ts` y `skills/design/`.
- **Métricas**: se derivan de los datos anteriores (`facts` en `src/data/site.ts`) y el
  conteo de estrellas del header se pide a la API de GitHub en build; si no responde,
  el link se muestra sin número.
- **Iconos de stack**: paths de [Simple Icons](https://simpleicons.org) (licencia CC0 1.0),
  vendorizados como datos en `src/data/tech-icons.ts`. Las marcas siguen siendo de sus dueños y
  acá sólo identifican la tecnología; EF Core usa la marca de .NET porque no tiene propia.

Al agregar una plantilla al CLI, hay que sumarla a `src/data/templates.ts` para que
aparezca en la grilla y en los conteos.

## Sistema de diseño (Material Design 3)

La fuente de verdad es `material-web/`: los tokens y componentes de
`design/md3-gallery/01-galeria-material-design-3.html`, los dashboards
`dashboards/md3/*/assets/styles.css` y los bloques `:root[data-color=...]` de
`material-web/index.html`. La landing reproduce ese sistema en `src/styles/`.

### Tokens de color y paletas

- Roles MD3 completos: `primary`, `on-primary`, `primary-container`, `on-primary-container`,
  `secondary*`, `tertiary*`, `error*`, `surface`, `on-surface`, `surface-variant`,
  `on-surface-variant`, `outline`, `outline-variant`, `surface-container-lowest/low/…/highest`,
  `inverse-surface`, `inverse-on-surface`, `inverse-primary`, `scrim`.
- **Rosa por defecto** (`#98316A`), igual que los dashboards MD3. `data-color` sobre
  `<html>` elige entre las siete paletas de marca: `rosa`, `morado`, `rojo`, `azul`,
  `verde`, `gris` y `amarillo`; cada una tiene su variante clara y oscura y los roles de
  `error` se comparten, como en `material-web/index.html`.
- El tema claro es la base de `:root`; el oscuro responde a `data-theme="dark"` y, sin
  elección guardada, a `prefers-color-scheme: dark`.
- La paleta se aplica antes del primer paint desde el script inline de `Layout.astro`,
  leyendo `localStorage['fwinit:color']` (default `rosa`). El selector compacto del header
  (siete swatches con `role="group"`, `aria-label` y `aria-pressed`, repetido en el panel
  móvil) escribe `data-color` y persiste la elección; `initColor` en `src/scripts/main.ts`
  mantiene el estado presionado sincronizado.
- El toggle claro/oscuro sigue igual: `fwinit:theme` en `localStorage`, `data-theme` en
  `<html>` y el mismo script inline de arranque.

### Tipografía, formas, elevación y movimiento

- Stack del sistema, sin fuentes remotas ni dependencias nuevas:
  `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` para
  UI y `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` para código.
- Escala tipográfica MD3 completa (display, headline, title, body y label en large/medium/small)
  expuesta como tokens `--text-*`, `--leading-*`, `--tracking-*`.
- Formas `--shape-none` a `--shape-full` (4, 8, 12, 16, 28 y pill); botones, chips y tabs
  usan pill, tarjetas `--shape-l` y bloques de código `--shape-l`.
- Elevación `--elev-0` a `--elev-5` con los valores claro/oscuro de la galería.
- Movimiento con `--ease-emphasized`, `--ease-standard`, `--dur-short/medium/long`; con
  `prefers-reduced-motion` las transiciones se anulan.
- La sintaxis de los code blocks se mapea a roles MD3 (`primary`, `tertiary`, `secondary`,
  `error`, `on-surface-variant`) para heredar el contraste de cada paleta.

### Componentes

- Botones filled (`btn--primary`), tonal (`btn--secondary`), outlined (`btn--ghost`) e icon
  buttons circulares, todos con state layer (`::before`) y foco visible de 3px en `primary`.
- Tarjetas tonales (`surface-container-low` + borde `outline-variant`), hover con borde
  `primary` y `--elev-2`.
- Filter chips con `aria-pressed`, tabs segmentadas de package manager, top app bar con
  blur y borde `outline-variant`, badges/chips tonales, accordion tipo lista MD3.
- El foco nunca se quita: `:focus-visible` usa un outline de 3px en el color primario de la
  paleta activa.

### Contraste y accesibilidad

- Las paletas son los valores medidos de `material-web`, pensados para WCAG AA sobre sus
  superficies pares en claro y oscuro; los textos usan siempre `on-*` sobre su rol.
- Skip-link, `:focus-visible` en todo focusable, `html.js` para reveal aditivo, panel móvil
  con focus trap y `Esc`, tabs ARIA con navegación por flechas, `aria-live` para conteos y
  copias, y `prefers-reduced-motion`.

## Demo animada de la CLI

El panel del hero reproduce una sesión real de `fwinit` dentro de la pestaña **sesión**: escribe
`fwinit`, despliega el menú de qué querés crear, responde backend, frontend, package manager y
git, muestra el resumen del scaffold y termina con `cd mi-proyecto && ls -a`.

- El transcript final está **completo en el HTML**: sin JS, con `prefers-reduced-motion` o si
  alguien llega tarde, se lee entero (la animación sólo escribe encima, nunca inventa texto).
- Se reproduce una vez cuando el panel entra en viewport (`IntersectionObserver`), se corta sola
  si la pestaña pasa a background y tiene un botón **Repetir** con `aria-label`.
- Reserva la altura final antes de empezar, así el panel no empuja el hero mientras escribe.
- El contenedor animado es `aria-hidden` y hay un resumen textual para lectores de pantalla.

## Imagen social

`public/og.svg` es un SVG de 1200×630 como default, con los colores de la paleta rosa MD3.
Algunas plataformas no renderizan SVG en OG: si vas a difundir la landing, reemplazalo por un
PNG de 1200×630 y actualizá los tags `og:image` / `twitter:image` en `src/layouts/Layout.astro`.

## Deploy

Salida 100% estática (`dist/`): Vercel, Netlify, Cloudflare Pages o cualquier hosting
de archivos. Recordá definir `PUBLIC_SITE_URL` en el entorno del deploy.
