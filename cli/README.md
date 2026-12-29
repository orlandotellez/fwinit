# fwinit

CLI para crear proyectos desde templates. Instalás una vez y scaffoldás proyectos con un comando: un solo template, un proyecto full stack completo (backend + frontend + base de datos), un sistema de diseño entero o un dashboard de ejemplo.

![fwinit TUI: flujo de crear proyecto — alcance, backend, frontend, sistema de diseño con galería, dashboard de ejemplo, nombre, package manager, layout, git, skills y resumen con árbol](https://raw.githubusercontent.com/orlandotellez/fwinit/main/docs/fwinit-demo.gif)

Flujo completo de **Crear proyecto** (`fwinit` → Crear proyecto): alcance **Full stack** → backend (Fastify) → frontend (Astro) → sistema de diseño (**MD3**, con su galería) → dashboard de ejemplo (**Barbería**) → nombre → package manager (`pnpm`) → layout por capas (`backend/` + `frontend/`) → git → skills del proyecto → agentes destino (`OpenCode` + `Pi`) → **Resumen** con ficha, preview del sistema y árbol de directorios → proyecto creado.

**Lobby de proyectos (`fwinit` fuera de un proyecto):** cards de todos tus proyectos fwinit registrados con specs, diseños y sistema instalado; Enter entra al menú del proyecto y **Ver todos los proyectos** vuelve a desplegar el lobby.

![fwinit lobby: cards de proyectos en la terminal, filtro y entrada al menú del proyecto](https://raw.githubusercontent.com/orlandotellez/fwinit/main/docs/fwinit-lobby.gif)

## Instalación

```bash
# pnpm (recomendado)
pnpm add -g fwinit

# npm
npm install -g fwinit

# bun
bun add -g fwinit
```

## Uso

```bash
# Menú interactivo (pantalla completa): Crear proyecto, Instalar Sistema de
# diseño, Instalar Skills, Abrir Studio o Ver todos los proyectos
# Si el cwd todavía no es un proyecto fwinit, abre el Lobby de proyectos
fwinit

# Lobby de proyectos fwinit registrados (cards en la terminal)
fwinit lobby

# Lobby en lista plana (sin TUI; también sin TTY o con NO_COLOR)
fwinit lobby --plain

# Crear un solo template (backend o frontend)
fwinit fastify mi-api
fwinit aspnet mi-app
fwinit react-native mi-mobile
fwinit flutter mi-app

# Dashboard estático: sistema + app + nombre (HTML/CSS/JS sin build)
fwinit md3 barberia mi-panel

# Elegir la app con flag (dos argumentos posicionales)
fwinit hig mi-panel --app barberia

# En terminal interactiva, si omitís la app te la pregunta
fwinit pastel mi-panel

# Flutter: saltear la pregunta de organización (bundle id)
fwinit flutter mi-app -o ar.miempresa

# Sistema de diseño completo en la raíz del proyecto (8 apps + template.json)
fwinit design md3 mi-proyecto
fwinit design cajora mi-proyecto --no-git

# Crear un proyecto completo: backend + frontend (+ db incluida)
fwinit fullstack mi-proyecto

# Elegir los templates sin preguntas (modo scripting/CI)
fwinit fullstack mi-proyecto -b fastify -f react-native -p pnpm

# Sistema de diseño de referencia en el proyecto: galería en design/design-system/<id>/index.html
fwinit astro mi-app --design-system md3
fwinit astro mi-app --design-system none

# Dashboard de ejemplo del sistema elegido: design/design-system/<id>/dashboard/<app>/
fwinit astro mi-app --design-system md3 --dashboard pos

# Skills del proyecto solo en los destinos elegidos (all por defecto; none no instala)
fwinit astro mi-app --project-skills opencode,pi

# Ver templates disponibles (agrupados por capa)
fwinit list

# Instalar skills globalmente (OpenCode, Pi, Gentle Shell, Agent Skills) — interactivo
fwinit skills

# Instalar skills globalmente sin preguntas (modo scripting/CI)
fwinit skills --global opencode,pi   # o: --global all
fwinit skills --global gentle-shell

# Instalar solo algunas skills
fwinit skills --global all --only create-specs,create-design-system,design

# Eliminar skills globales (mismos flags; interactivo pregunta qué eliminar)
fwinit skills --remove
fwinit skills --global all --remove
fwinit skills --global pi --remove --only design

# Ver en el navegador las skills instaladas y las specs/ del proyecto en modo
# solo lectura (visor local: no ejecuta agentes ni instala nada)
fwinit studio

# Ayuda
fwinit --help
```

### Lobby de proyectos

`fwinit` sin argumentos abre el **Lobby** cuando el directorio actual no es un proyecto fwinit; si el cwd ya fluye como proyecto fwinit, arranca directo en el menú del proyecto (que incluye el ítem **Ver todos los proyectos** para abrir el lobby en la terminal). El lobby lee el mismo registro `projects.json` que fwinit Studio (`~/.config/fwinit-studio/projects.json`, o `FWINIT_PROJECTS_FILE`).

Cada proyecto se muestra como una card con nombre, badge `fwinit`/`sin fwinit`, ruta corta con `~`, contadores (`specs N · designs N · sistema instalado`), última apertura y marca `(actual)` si es el proyecto del cwd. El grid usa 3 columnas en terminales anchas (~106+ columnas), 2 desde ~70 y 1 cuando la terminal es angosta.

```
FWINIT / lobby · 3 proyectos

┌────────────────────────────────────┐  ┌────────────────────────────────────┐  ┌────────────────────────────────────┐
│ ▸ mi-api (actual)           fwinit │  │   panel-md3                 fwinit │  │   viejo                 sin fwinit │
│ ~/work/mi-api                      │  │ ~/work/panel-md3                   │  │ ~/work/viejo                       │
│ specs 3 · designs 0 · —            │  │ specs 1 · designs 2 · md3          │  │ specs 0 · designs 0 · —            │
│ abierto hace 2h                    │  │ abierto 2024-05-01                 │  │ abierto 2024-04-20                 │
└────────────────────────────────────┘  └────────────────────────────────────┘  └────────────────────────────────────┘

↑↓←→ mover · Enter entrar · c crear · a agregar · x quitar · / filtrar · q salir
```

- **Teclas**: `↑↓←→` / `h j k l` / `Tab` mover por el grid, `Enter` entrar al proyecto elegido, `c` crear un proyecto con el flujo del CLI (y registrarlo y abrirlo), `a` agregar un proyecto por ruta (acepta `~`), `x` quitar el proyecto seleccionado (confirmación `y/N`), `/` filtrar por nombre o ruta (se escribe el filtro; `Esc` lo limpia), `q` o `Esc` salir.
- **Enter (abrir proyecto)**: ejecuta el menú del proyecto en el CLI apuntando a esa raíz (cambia el cwd de forma temporal y lo restaura al salir), actualiza `lastOpenedAt` y al volver del menú regresa al Lobby. Si la ruta ya no existe, avisa en línea y ofrece quitar el proyecto.
- **Fallback**: sin TTY, con `NO_COLOR`/`--no-color` o con `fwinit lobby --plain` se imprime la lista plana (`NAME  PATH  specs=N designs=N system=<id|->`), sin secuencias ANSI.

### Modo interactivo (TUI en pantalla completa)

`fwinit` sin argumentos abre el menú principal en **pantalla alternativa** (como `htop`/`vim`): no se ven los comandos previos del shell ni la salida va scrolleando; cada paso se redibuja en el lugar. Al terminar (o cancelar con `Esc`) se restaura la terminal y el resultado final queda impreso en el scrollback normal.

```
? ¿Qué querés hacer?
❯ Crear proyecto                        ┌─ Detalle ─────────────────────────────┐
  Instalar Sistema de diseño            │ descripción y qué hace la opción      │
  Instalar Skills                       │ resaltada (se actualiza con ↑↓ / j k) │
  Abrir Studio                          └───────────────────────────────────────┘
```

- **Crear proyecto**: submenú `Full stack` / `Solo backend` / `Solo frontend`. Pregunta templates (backend/frontend), sistema de diseño opcional, dashboard de ejemplo opcional, skills del proyecto, nombre, package manager, layout y git.
- **Instalar Sistema de diseño**: elegís uno de los 8 sistemas y crea un proyecto nuevo con el sistema completo (8 apps + `template.json`) en la raíz.
- **Instalar Skills**: instalar o eliminar el bundle en las ubicaciones globales de OpenCode, Pi, Gentle Shell y Agent Skills.
- **Abrir Studio**: corre el studio local en la misma sesión; `Abrir de nuevo en el navegador`, `Cerrar el studio` o `Esc` para volver al menú.
- **Ver todos los proyectos**: abre el Lobby de proyectos en la terminal (cards con `↑↓←→`/`Enter`) sin abrir el navegador; al salir del lobby se vuelve al menú del proyecto.
- **Paneles de selección**: todos los selectores muestran a la izquierda el título + nombres y a la derecha el cuadro **Detalle** de la opción resaltada (paleta/tipografía reales para sistemas de diseño, descripción y destino para dashboards, rutas para destinos de skills). En terminal angosta (< ~78 columnas) el detalle se apila debajo. La fila activa va entera en el acento rojizo de la marca; las demás conservan el color de su tecnología.
- **Teclas**: `↑↓` / `j k` mover, `Enter` seleccionar/confirmar, `Esc` volver al paso anterior/menú (en el menú raíz cancela y sale), `Ctrl+C` sale de forma limpia restaurando la terminal. En selección múltiple: `Espacio` marca/desmarca, `a` selecciona todas / ninguna.
- **Paso de skills del proyecto** (antes del Resumen): `¿Querés que el proyecto incluya las Skills?` (default sí) y, si aceptás, multi-selector con `OpenCode` (`.opencode/`), `Pi` (`.pi/`) y `Gentle Shell` (`.agents/`). Si decís no o no marcás ninguno, no se crean esas carpetas.
- **Resumen antes de crear**: a la izquierda la ficha del proyecto (nombre, stack, diseño, dashboard, layout, git, skills, destino y ficha del sistema de diseño); a la derecha el cuadro **`Árbol de directorios que se va a generar`**. Después de crear, el cartel final con árbol y próximos pasos queda en el scrollback.
- **`--no-fullscreen`** o `FWINIT_NO_FULLSCREEN=1`: usa el modo lineal de siempre (sin pantalla alternativa). Sin TTY o con flags que responden todo el flujo tampoco se usa fullscreen.

### Dashboards estáticos (8 sistemas × 8 apps)

Los templates `md3`, `hig`, `skillset`, `skeleton`, `pastel`, `console`, `fluent` y `cajora` instalan un dashboard estático (HTML, CSS y JS, sin build ni dependencias) en la raíz del proyecto. Cada uno trae las 8 apps: `barberia`, `inventario`, `pos`, `agenda`, `restaurante`, `finanzas`, `rrhh` y `crm`.

```bash
fwinit md3 barberia mi-panel            # copia templates/MD3/barberia/ → mi-panel/
fwinit md3 mi-panel --app barberia      # la app se elige con --app
fwinit md3 mi-panel                     # sin app: la pregunta en modo interactivo
```

- El proyecto generado tiene `index.html`, sus sub-páginas y `assets/` en la raíz (no usa layout de capa).
- La app se pregunta con los labels de `material-web/index.html`: Barbería, Inventario, Punto de venta, Agenda, Restaurante + KDS, Finanzas, RRHH y CRM.
- Sin app y sin TTY sale con código 1 y lista las apps válidas. Un sistema o una app inválidos también salen con 1 nombrando las opciones válidas.
- Los dashboards no aparecen como frontend en `fullstack` (que sigue usando Astro, Tauri, React Native y Flutter); `fwinit list` los muestra junto al resto.
- No llevan `npm install` ni `build`: `postInit.install` avisa que no hay dependencias y `postInit.dev` sirve la carpeta con `python3 -m http.server 8080`.

### Sistemas de diseño

Los 8 sistemas (`md3`, `hig`, `skillset`, `skeleton`, `pastel`, `console`, `fluent` y `cajora`) se pueden usar de tres formas:

```bash
# 1) Proyecto nuevo con el sistema completo: las 8 apps + template.json en la raíz
fwinit design md3 mi-proyecto
fwinit design cajora mi-proyecto --no-git

# 2) En un proyecto de frontend (Solo frontend / Full stack): copia la galería
#    de referencia a design/design-system/<id>/index.html (+ design.json si existe)
fwinit astro mi-app --design-system md3          # o: --design-system none

# 3) Además, un dashboard de ejemplo del sistema elegido
fwinit astro mi-app --design-system md3 --dashboard pos
# → design/design-system/md3/dashboard/pos/ (index + sub-páginas + assets/)
```

En el flujo interactivo la pregunta de sistema de diseño incluye el cuadro **Detalle** con la ficha real de la galería (título, brief, paleta, tipografía y apps) más los destinos debajo:

```
fwinit design <sistema> <nombre>     # proyecto nuevo con el sistema completo
fwinit <sistema> <app> <nombre>      # proyecto nuevo con un solo dashboard
```

### Studio local (`fwinit studio`)

Visor local de **solo lectura** en el navegador (escucha en `127.0.0.1`, rutas `GET`/`HEAD`): skills instaladas para OpenCode, Pi y Gentle Shell (globales y del proyecto) y el árbol de `specs/` del directorio actual renderizado como documentación navegable. La tab **Design** muestra los 8 sistemas de diseño, su galería real (paleta/tipografía/componentes), sus demos y el **sistema de diseño del propio proyecto** si existe `design/design-system/<slug>/` (reconocido como "Este proyecto", con su galería y dashboards descargados en `design/design-system/<slug>/dashboard/<app>/`).

```bash
fwinit studio                 # elige un puerto libre y abre el navegador
fwinit studio --port 4321     # puerto fijo
fwinit studio --no-open       # sólo imprime la URL (útil por SSH)
fwinit studio --token abc123  # exige token de sesión en API, previews y UI
fwinit studio --projects-config ~/.config/fwinit-studio/projects.json --resources ./resources
fwinit studio --desktop       # sidecar: puerto efímero, imprime FWINIT_STUDIO_READY y no abre navegador
```

El servidor expone `GET /api/health`, `GET/POST /api/projects`, `DELETE /api/projects/<id>`, `POST /api/projects/create`, `POST /api/projects/create/step` y `GET /api/templates`; todas las rutas existentes aceptan `?project=<id>` para operar sobre un proyecto registrado. `POST /api/projects/create/step` recibe `{ answers }` y devuelve el siguiente paso del wizard (`step`, `ready`, `plan`, `answers`) con las mismas preguntas y condicionales del flujo del CLI; `POST /api/projects/create` acepta `{ parentDir, answers }` (o la forma legacy `{ template, name, parentDir }`) y crea el proyecto aplicando ese flujo completo. El registro vive en `--projects-config`, `FWINIT_PROJECTS_FILE` o `projects.json` del directorio de configuración del usuario. Los recursos empaquetados (`templates/`, `galleries/`, `skills/`) se resuelven con `--resources`, `FWINIT_RESOURCES_DIR`, `resources/` junto al ejecutable o la raíz del repo. El modo `--desktop` genera un token aleatorio cuando no se pasa `--token`, y `GET /?token=<t>` setea la cookie de sesión `fwinit_studio`. Para compilar y probar el sidecar: `bun run build:sidecar` y `bun run sidecar:smoke`.


#### Editor de diseños (Design → Editor)

La tab **Design** tiene dos modos: **Ver** (sistema del proyecto + los 8 sistemas + **Mis diseños**) y **Editor**. El editor crea diseños en `design/<slug>/` (`design.json`, `index.html`, `styles.css`, `assets/`): un diseño puede ser por bloques (`sección`, `contenedor`, `título`, `texto`, `botón`, `campo`, `tarjeta`, `imagen`, `divisor` con `screens` / `activeScreenId`) o un HTML autocontenido (`document.html`: CSS/JS inline, `@media`, `dialog`, etc.) que se guarda verbatim en `index.html` con un `design.json` mínimo `{ title, html: true }`; usalo cuando el contrato de la galería exija `@media` o JS reales (sidebar sticky, menú hamburguesa con `dialog`, bottom nav + FAB) en vez de sustituir el contrato en silencio. El editor muestra solo el panel izquierdo de **Navegación** (pantallas del diseño) y el canvas como iframe same-origin del preview (`/design-preview/<slug>/index.html`) con viewports escritorio/tablet/móvil, así el canvas se ve igual que el preview (mismos tokens, colores y HTML).

La vista previa/exportación queda en `/design-preview/<slug>/index.html`; para diseños HTML se sirve tal cual sin regenerarse.

#### Conectar Gentle Shell GPUI y OpenCode por MCP

El Studio expone un servidor MCP local por stdio para que los agentes que ya usás en la terminal (Gentle Shell GPUI/Pi y OpenCode) entiendan el sistema de diseño del proyecto y operen sobre los diseños sin cargar claves de IA en el Studio:

```bash
fwinit studio connect            # conecta Gentle Shell/Pi y OpenCode en el proyecto
fwinit studio connect --agent opencode
fwinit studio connect --agent gentle-shell
fwinit studio mcp --project .    # servidor MCP que lanzan los agentes
```

`connect` escribe o actualiza de forma idempotente `.pi/mcp.json` (servidor `fwinit-studio` para Gentle Shell/Pi, que se lee al aceptar el proyecto como confiable), el `mcp.json` global de Gentle Shell (`~/.gentle-shell/agent/mcp.json`, con `cwd: "."` para usar el proyecto activo en cualquier sesión) y `opencode.json` del proyecto (para OpenCode), preservando el resto de la configuración. También crea o actualiza un bloque administrado en `AGENTS.md` con las instrucciones para que ambos agentes usen siempre el MCP, respeten el sistema de diseño y guarden con `write_design` sin que haga falta repetírselo en cada pedido. Reiniciá el agente o abrí una sesión nueva después de conectar.

El resumen de `fwinit studio` muestra una línea `MCP` con el estado de OpenCode y Gentle Shell/Pi (`conectado`, `configurado` o `sin conectar`); en el panel interactivo, si el MCP no está conectado aparece la acción **Conectar MCP** para escribir las configuraciones del proyecto sin salir del Studio. El MCP `fwinit-studio` entrega contexto con el sistema de diseño activo (paleta, tokens CSS, tipografía, reglas de composición y responsive parseadas de su galería, el puntero a la galería con ruta y tamaño, `reference: { desktop, mobile }` con las rutas de las imágenes de referencia del shell, `design/system.md` del proyecto cuando existe y archivos de `design/design-system/<id>/`) además de `projectSystems` (ids de los sistemas instalados en el proyecto con `design/design-system/<id>/index.html`), `recommendedSystem` (el sistema del diseño activo o el único sistema instalado del proyecto) e `installedInProject` por sistema; también expone las herramientas `studio_context`, `read_design`, `read_design_file`, `read_design_system_file`, `read_design_system_gallery`, `read_design_system_reference` y `write_design`. Si el proyecto tiene un sistema instalado, es el sistema que hay que usar: nunca elijas otro por criterio estético y, si no hay diseño, pedile al usuario que lo cree en Studio (Nuevo diseño) o usá solo un sistema instalado. `read_design_system_gallery` devuelve la galería completa (HTML íntegro, sin truncar) de `design/design-system/<id>/index.html`; leer la galería del sistema activo es obligatorio en la sesión del MCP: `write_design` rechaza el guardado si el sistema del diseño no está instalado en el proyecto cuando hay al menos uno instalado, y también hasta que esa sesión lea la galería completa (con `read_design_system_gallery` o `read_design_system_file` con `index.html`), y queda habilitado en cuanto la lee (si el proyecto no tiene archivos de galería instalados, no bloquea). `studio_context` devuelve el contexto JSON y, si el sistema recomendado/activo tiene imágenes de referencia del shell, agrega después las imágenes como bloques `image` (PNG base64) con su explicación (sidebar de escritorio y navegación móvil), y verlas ahí ya las marca como vistas en la sesión; `read_design_system_reference` vuelve a devolver esas imágenes como bloques `image` (PNG base64) con su explicación. Si el proyecto tiene `design/design-system/<id>/reference/*.png`, `write_design` rechaza el guardado hasta que esta sesión haya visto todas esas imágenes (con `studio_context` o `read_design_system_reference`; sin referencias en el proyecto, no bloquea). `POST /api/designs` aplica la misma regla: con sistemas instalados, usar un `designSystem` no instalado responde 400, y si falta y hay exactamente uno instalado lo usa por defecto. `write_design` valida `design/<slug>/design.json`, regenera `styles.css` con los tokens del sistema de diseño e `index.html` con la vista previa multipantalla; si el documento trae `document.html` (string no vacío, HTML autocontenido con CSS/JS inline), aplica los mismos gates y lo escribe tal cual en `design/<slug>/index.html` con un `design.json` mínimo `{ title, html: true }` sin validar bloques ni regenerar el preview. Si el Studio está abierto, al volver el foco al navegador recarga el diseño modificado por el agente.

### Proyecto full stack

```bash
fwinit fullstack mi-proyecto
```

Pregunta qué backend querés (ASP.NET, Express, Fastify, Node.js Vanilla) y qué frontend (React Native, Flutter, Astro, Tauri). Genera:

```
mi-proyecto/
├── backend/          # API (template elegido — trae su DB: Prisma o EF)
├── frontend/         # App (template frontend elegido)
├── .gitignore        # .atl/ · odd  (.opencode/, .pi/ y .agents/ SÍ se versionan)
├── .opencode/        # Skills de OpenCode (create-specs, create-specs-from-code, create-prompt, create-design-system)
├── .pi/              # Mismo bundle para Pi (skills + prompt templates)
├── .agents/          # Mismo bundle para Gentle Shell, Freebuff y agentes Agent Skills
├── design/           # Diseños del proyecto (design/<slug>/)
│   └── design-system/  # Opcional: galería del sistema elegido + dashboard de ejemplo
├── README.md         # Cómo correr backend y frontend
└── specs/            # La creás con /create-specs
```

La base de datos no se configura aparte: viene incluida en el template backend (Prisma en los templates JS/TS, EF Core en ASP.NET).

### Layout de capa (monorepo liviano)

Al crear un solo template, el CLI pregunta si querés empaquetar el código en una carpeta de capa (default: sí):

```bash
# backend/ + .opencode/ + specs/ al mismo nivel
fwinit express mi-api
# raíz limpia (todo el código en mi-api/)
fwinit express mi-api --no-backend
# forzar el layout de capa sin preguntas
fwinit express mi-api --backend
```

Igual para frontend: `fwinit react-native mi-app` o `fwinit flutter mi-app` pregunta por `frontend/`.

## Flags

| Flag | Descripción |
|------|-------------|
| `-p, --pm <manager>` | Package manager: `npm`, `pnpm` o `bun` (saltea la pregunta) |
| `-o, --org <domain>` | Organización reverse-domain del bundle id. Solo aplica a Flutter (saltea la pregunta; default `com.example`) |
| `--backend` | Empaquetar el código en `backend/` (solo modo single, saltea la pregunta) |
| `--no-backend` | Dejar el código en la raíz del proyecto (saltea la pregunta) |
| `-b, --backend-template <tpl>` | Backend a usar en fullstack (saltea la pregunta) |
| `-f, --frontend-template <tpl>` | Frontend a usar en fullstack (saltea la pregunta) |
| `--app <slug>` | App del dashboard a instalar con dos argumentos posicionales (`fwinit <sistema> <nombre> --app <app>`) |
| `--design-system <sistema\|none>` | Sistema de diseño en proyectos de frontend: copia su galería a `design/design-system/<id>/index.html` (`none` lo omite) |
| `--dashboard <app\|none>` | Dashboard de ejemplo a copiar dentro de `design/design-system/<id>/dashboard/<app>/` (requiere un sistema de diseño real) |
| `--project-skills <all\|none\|lista>` | Destinos de skills del proyecto: `all` (default), `none` o `opencode,pi,gentle-shell` |
| `--no-fullscreen` | No usar pantalla completa en el menú/flujo interactivo (también `FWINIT_NO_FULLSCREEN=1`) |
| `--git` | Inicializar un repositorio git (saltea la pregunta) |
| `--no-git` | No inicializar git (saltea la pregunta) |

## Templates disponibles

| Template | Capa | Descripción | Runtime |
|----------|------|-------------|---------|
| `aspnet` | backend | API REST con ASP.NET Core, Clean Architecture y C# | dotnet |
| `express` | backend | API REST con Express, Prisma, TypeScript y Bun | bun |
| `fastify` | backend | API REST con Fastify, Prisma, TypeScript y Bun | bun |
| `nodejs` | backend | API con Node.js puro, Prisma, TypeScript y tsx | node |
| `astro` | frontend | Landing estática con Astro 7 y TypeScript | node |
| `tauri` | frontend | Dashboard de escritorio con React, Vite y Tauri 2 | node |
| `react-native` | frontend | App móvil con React Native, Expo y TypeScript | node |
| `flutter` | frontend | App multiplataforma con Flutter, Clean Architecture y Riverpod | flutter |
| `md3` | frontend | Dashboards estáticos de Material Design 3: 8 apps en HTML, CSS y JS, sin build | node |
| `hig` | frontend | Dashboards estáticos de Apple Human Interface Guidelines: 8 apps en HTML, CSS y JS, sin build | node |
| `skillset` | frontend | Dashboards estáticos de Skillset neutro: 8 apps en HTML, CSS y JS, sin build | node |
| `skeleton` | frontend | Dashboards estáticos de Skeleton wireframe: 8 apps en HTML, CSS y JS, sin build | node |
| `pastel` | frontend | Dashboards estáticos de Pastel tarjetas suaves: 8 apps en HTML, CSS y JS, sin build | node |
| `console` | frontend | Dashboards estáticos de Console estilo opencode: 8 apps en HTML, CSS y JS, sin build | node |
| `fluent` | frontend | Dashboards estáticos de Fluent 2 Microsoft: 8 apps en HTML, CSS y JS, sin build | node |
| `cajora` | frontend | Dashboards estáticos de Cajora: 8 apps en HTML, CSS y JS, sin build | node |

Los ocho templates de dashboard son estáticos: cada uno agrupa las 8 apps y el CLI copia solo la elegida a la raíz del proyecto. Quedan fuera de las opciones de frontend de `fullstack`, pero `fwinit list` los muestra junto al resto.

La capa y el runtime son metadata de cada template (`layer` y `runtime` en `templates/<TEMPLATE>/template.json`), pero **el template se registra en `cli/src/templates.ts`**: el `template.json` documenta y aporta los comandos de `postInit`, no resuelve el alias. Para sumar un template nuevo alcanzan la carpeta, su `template.json` y su entrada en `TEMPLATES`.

Flutter es el único template que pregunta una identidad propia: la organización reverse-domain (default `com.example`) para armar los bundle ids nativos. `-o, --org` la saltea; en modo scripting/CI se usa el default.

El runtime `bun` de un template se porta automáticamente a `node` (npm/pnpm) si elegís npm o pnpm: scripts con `tsx`, tests con `vitest` y sin `bun-types`.

## Qué hace

1. Descarga el ZIP del repositorio de templates desde GitHub (una sola vez, también en fullstack)
2. Extrae y copia el template (o los dos, `backend/` + `frontend/`) al proyecto; en dashboards copia solo la carpeta de la app elegida (`index.html`, sub-páginas y `assets/`) a la raíz
3. Sustituye el nombre del proyecto (package.json, app.json de Expo, proyectos ASP.NET con "Example", y en Flutter el paquete Dart, los imports, los bundle ids nativos y los nombres de binario)
4. Si corresponde, porta el template de runtime bun a node (npm/pnpm)
5. Instala el bundle de skills solo en los destinos elegidos del proyecto (`.opencode/` OpenCode, `.pi/` Pi, `.agents/` Gentle Shell / Agent Skills): `create-specs`, `create-specs-from-code`, `create-prompt` y `create-design-system`. Si elegís no incluir skills, no se crea ninguna de esas carpetas
6. Limpia los lock files (cada proyecto instala los suyos; incluye `pubspec.lock` en Flutter)
7. Si corresponde, copia la galería del sistema de diseño (`design/design-system/<id>/index.html` + `design.json`) y/o el dashboard de ejemplo (`design/design-system/<id>/dashboard/<app>/`)
8. Si lo elegís (o pasás `--git`), inicializa un repositorio git en la raíz
9. Te muestra los próximos pasos (install y dev de cada carpeta), el cómo abrir el studio (`fwinit studio` → tab Design) y las líneas de sistema de diseño/dashboard/git aplicables

En modo fullstack (y single con layout de capa) crea además `.gitignore` y `README.md` en la raíz: el `.gitignore` excluye solo el estado local de AI (`.atl/` y `odd`). `.opencode/`, `.pi/` y `.agents/` NO se ignoran — los bundles de skills se versionan con el proyecto. `design/design-system/` también se versiona (galería + dashboard de ejemplo). Los proyectos anteriores con la carpeta `design-system/` en la raíz se siguen leyendo como fallback, pero todo lo nuevo se escribe en `design/design-system/`.

## Desarrollo

```bash
# pnpm (recomendado)
pnpm install
pnpm run build        # build a dist/
pnpm run dev          # watch mode
pnpm run start        # ejecutar desde dist/
pnpm run typecheck    # type check

# npm
npm install
npm run build
npm run dev
npm run start
npm run typecheck

# bun
bun install
bun run build
bun run dev
bun run start
bun run typecheck
```

### Probar localmente

```bash
node dist/index.js list
node dist/index.js fastify mi-api
node dist/index.js fullstack mi-proyecto -b fastify -f react-native -p pnpm
```

### Link global para desarrollo

```bash
# pnpm (recomendado)
pnpm link --global

# npm
npm link

# bun
bun link
```

Ahora `fwinit` está disponible en todo el sistema.

## Solución a problemas comunes

### pnpm: "Unable to find the global bin directory"

pnpm no tiene configurado el directorio global. Corré esto una vez:

```bash
pnpm setup
source ~/.bashrc  # o reiniciá la terminal
```

### bun: "add the global bin folder to $PATH"

bun se instaló pero falta agregar su directorio al PATH. Agregalo a tu `.bashrc` o `.zshrc`:

```bash
export PATH="$HOME/.bun/bin:$PATH"
```

Después reiniciá la terminal o corré `source ~/.bashrc`.

## Licencia

MIT