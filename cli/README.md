# fwinit

CLI para crear proyectos desde templates. Instalás una vez y scaffoldás proyectos con un comando: un solo template, o un proyecto full stack completo (backend + frontend + base de datos).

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
# Menú interactivo: elegís entre full stack, solo backend o solo frontend
fwinit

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

# Crear un proyecto completo: backend + frontend (+ db incluida)
fwinit fullstack mi-proyecto

# Elegir los templates sin preguntas (modo scripting/CI)
fwinit fullstack mi-proyecto -b fastify -f react-native -p pnpm

# Ver templates disponibles (agrupados por capa)
fwinit list

# Instalar skills globalmente (OpenCode, Pi, Gentle Shell, Agent Skills) — interactivo
fwinit skills

# Instalar skills globalmente sin preguntas (modo scripting/CI)
fwinit skills --global opencode,pi   # o: --global all
fwinit skills --global gentle-shell

# Instalar solo algunas skills
fwinit skills --global all --only create-specs,design

# Eliminar skills globales (mismos flags; interactivo pregunta qué eliminar)
fwinit skills --remove
fwinit skills --global all --remove
fwinit skills --global pi --remove --only design

# Ver en el navegador las skills instaladas (el contenido de cada SKILL.md se
# lee en su propia página), ejecutar una skill con el agente que elijas —la
# ejecución deja una sesión retomable en ese agente— y consultar el historial de
# ejecuciones del proyecto
fwinit studio

# Ayuda
fwinit --help
```

### Modo interactivo

`fwinit` sin argumentos abre el menú principal:

```
? ¿Qué querés crear?
> Full stack (backend + frontend)
  Solo backend (API)
  Solo frontend (app)
  Skills globales (instalar / eliminar)
```

- **Full stack**: te pregunta primero el backend y después el frontend, y arma el monorepo completo.
- **Solo backend / Solo frontend**: te pregunta el template de la capa, el nombre, el layout y el package manager.

### Dashboards estáticos (7 sistemas × 8 apps)

Los templates `md3`, `hig`, `skillset`, `skeleton`, `pastel`, `console` y `fluent` instalan un dashboard estático (HTML, CSS y JS, sin build ni dependencias) en la raíz del proyecto. Cada uno trae las 8 apps: `barberia`, `inventario`, `pos`, `agenda`, `restaurante`, `finanzas`, `rrhh` y `crm`.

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
├── .opencode/        # Skills de OpenCode (create-specs, create-specs-from-code, create-prompt, biblioteca de diseño y catálogo ui-ux-pro-max)
├── .pi/              # Mismo bundle para Pi y Gentle Shell (skills + prompt templates)
├── .agents/          # Mismo bundle para Freebuff y agentes Agent Skills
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

Los siete templates de dashboard son estáticos: cada uno agrupa las 8 apps y el CLI copia solo la elegida a la raíz del proyecto. Quedan fuera de las opciones de frontend de `fullstack`, pero `fwinit list` los muestra junto al resto.

La capa y el runtime son metadata de cada template (`layer` y `runtime` en `templates/<TEMPLATE>/template.json`), pero **el template se registra en `cli/src/templates.ts`**: el `template.json` documenta y aporta los comandos de `postInit`, no resuelve el alias. Para sumar un template nuevo alcanzan la carpeta, su `template.json` y su entrada en `TEMPLATES`.

Flutter es el único template que pregunta una identidad propia: la organización reverse-domain (default `com.example`) para armar los bundle ids nativos. `-o, --org` la saltea; en modo scripting/CI se usa el default.

El runtime `bun` de un template se porta automáticamente a `node` (npm/pnpm) si elegís npm o pnpm: scripts con `tsx`, tests con `vitest` y sin `bun-types`.

## Qué hace

1. Descarga el ZIP del repositorio de templates desde GitHub (una sola vez, también en fullstack)
2. Extrae y copia el template (o los dos, `backend/` + `frontend/`) al proyecto; en dashboards copia solo la carpeta de la app elegida (`index.html`, sub-páginas y `assets/`) a la raíz
3. Sustituye el nombre del proyecto (package.json, app.json de Expo, proyectos ASP.NET con "Example", y en Flutter el paquete Dart, los imports, los bundle ids nativos y los nombres de binario)
4. Si corresponde, porta el template de runtime bun a node (npm/pnpm)
5. Instala `.opencode/`, `.pi/` y `.agents/` con las skills `create-specs` y `create-specs-from-code`, sus comandos (`/create-specs` rutea entre ambos según el estado del repo), la biblioteca de diseño y el catálogo `ui-ux-pro-max` (mismo bundle para OpenCode, Pi/Gentle Shell y Agent Skills: elegí el agente que quieras)
6. Limpia los lock files (cada proyecto instala los suyos; incluye `pubspec.lock` en Flutter)
7. Si lo elegís (o pasás `--git`), inicializa un repositorio git en la raíz
8. Te muestra los próximos pasos (install y dev de cada carpeta)

En modo fullstack (y single con layout de capa) crea además `.gitignore` y `README.md` en la raíz: el `.gitignore` excluye solo el estado local de AI (`.atl/` y `odd`). `.opencode/`, `.pi/` y `.agents/` NO se ignoran — los bundles de skills se versionan con el proyecto.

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