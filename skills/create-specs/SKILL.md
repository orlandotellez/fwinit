---
name: create-specs
description: "Trigger: create-specs, specs, crear specs, especificaciones, proyecto nuevo. Create the specs/ folder for a NEW project: documentation only, minimal flat layout — docs/ (project description + PRD) and modules/ (one file per module: backend.md, db.md, frontend.md, optional api.md). No task checklists. For an existing codebase use create-specs-from-code."
license: Apache-2.0
metadata:
  author: "orlandotellez"
  version: "2.1"
---

## Activation Contract

Run when invoked via `/create-specs <project description>` or when the user asks to create the `specs/` folder for the current project. The supplied description is the seed; the skill turns it into a minimal specification tree at the project root.

## Hard Rules

- **Minimal flat tree: 5 files (6 with `api.md`).** `specs/` holds exactly `docs/01-descripcion-proyecto.md`, `docs/02-requisitos-del-producto.md` and one file per module inside `modules/` (`backend.md`, `db.md`, `frontend.md`, plus `api.md` only when its gate triggers). Never create subfolders inside `modules/`, never write a `README.md` per module, never split by entity, enum, domain, screen or endpoint — that grouping lives as sections inside the single module file. Add a new file only when the user explicitly asks for it.
- **Group content by DOMAIN inside `db.md`, never 1:1 with entities.** The ENTITY SET is never reduced — every entity, enum and data flow implied by the description must be documented, just grouped as sections/table rows inside `modules/db.md`. "20 entities = 20 files" is forbidden; "20 entities grouped by domain inside db.md" is mandatory.
- **BATCHING OBLIGATORIO — Escribe en PARALELO, en lotes.** Agrupa TODO archivo cuyo contenido no dependa de otro y ejecuta esos writes en el MISMO turno (los 3–4 archivos de `modules/` son independientes entre sí: van juntos en un solo turno). Serializa SOLO `docs/02-requisitos-del-producto.md`, que deriva del árbol terminado.
- **CHECKLIST OBLIGATORIO antes de cada turno:**
  [ ] Identifiqué los archivos independientes del lote
  [ ] Los agrupé en una sola llamada multi-Write
  [ ] No hay dependencias entre ellos
  [ ] Solo entonces ejecuto
- **Prohibido:** escribir 1 archivo por turno. "Un archivo por turno" duplica el tiempo de pared sin ganancia.
- **Documentation only.** This skill never writes task checklists, progress trackers, backlogs or implementation task files. `specs/` holds exactly two folders: `docs/` and `modules/`.
- **Keep the specs root free of standalone documents.** `docs/` is the single container for every project document; the root holds only the two folders (`docs/`, `modules/`). Never write `descripcion-proyecto.md`, `global-instruction.md`, or any newer document at the root — a root copy and a `docs/` copy of the same document is how they drift apart.
- **Two levels, never mixed.** `docs/` holds the general project documentation and the PRD (`02-requisitos-del-producto.md`); `modules/` holds the technical module documentation. A general document never goes inside `modules/`, and detailed module content never goes inside `docs/`.
- Create `specs/` only at the project root. Never overwrite an existing `specs/` tree without explicit user approval.
- Detect the stack before writing: `*.csproj` → ASP.NET Core; `package.json` → fastify, express, node, or react-native/expo; `prisma/`, `migrations/`, `*.sql` → DB stack. Generate module content for the detected stack, never generic filler.
- Follow the Spec Tree Contract exactly: each file has a fixed name and a fixed purpose; do not invent extra root files or module files.
- Every module doc must be concrete and project-specific: name real entities, real endpoints, real screens, real fields. Vague placeholders like "TODO" or "implementar lógica" are forbidden.
- Write artifacts in the project's language with a neutral, professional register. English repos get English docs; Spanish repos get neutral Spanish — never slang.
- `docs/02-requisitos-del-producto.md` is MANDATORY: a plain-language document covering the product requirements — every module, screen, endpoint count, entity group, integration, and flow it mentions must exist in the generated specs tree — derive, never invent. It is written LAST, when the rest of the tree is final. **It never mentions technologies**: no languages, frameworks, libraries, database engines, servers, hosting or infrastructure — that lives in `modules/backend.md`, `modules/db.md` and `modules/frontend.md`; the PRD speaks only in product and business terms.
- Review the generated tree before reporting: `docs/` has exactly the two documents, `modules/` has `backend.md`, `db.md` (unless the no-persistence gate), `frontend.md` (unless the no-client gate) and `api.md` only when its gate triggered, and the root contains only `docs/` and `modules/`.

## Decision Gates

| Situation | Action |
|-----------|--------|
| Description too vague to derive features/modules | Ask one focused clarifying question before generating |
| `specs/` already exists | Confirm overwrite or merge scope with the user |
| Project has THIRD-PARTY consumers of its API (external integrations, a public developer portal) | Add `modules/api.md` with the complete public contract in that single file; the app's own frontend still consumes the API section of `modules/backend.md`. Do NOT add it just because the frontend exists — that API is already covered |
| Project has no persistent storage (pure static site, prototype) | State it explicitly in the "Fuera de alcance" section of `docs/01-descripcion-proyecto.md` and skip `modules/db.md` |
| Project has no client (API or backend-only service) | Skip `modules/frontend.md` and say so in the report |
| Project has no server (static site, local-only app) | Skip `modules/backend.md` (and `api.md`) and say so in the report |
| A strong architectural decision is made during generation (pattern choice, DB engine, auth provider) | Record it in the module file it belongs to (`modules/backend.md`, `modules/db.md`, `modules/frontend.md`) with rationale and alternatives; in the PRD describe only its product effect, never the technology |

## Spec Tree Contract

Build exactly this tree (skip a module file only when its gate above applies):

```
specs/
├── docs/
│   ├── 01-descripcion-proyecto.md         # full project description (product only, no technologies)
│   └── 02-requisitos-del-producto.md      # product requirements (PRD): 11 sections, product language, no technologies
└── modules/
    ├── backend.md                         # server: stack, architecture, full API, security, config/env, integrations, testing
    ├── db.md                              # persistence: engine, migrations, full data model grouped by domain, enums, data flows, conventions
    ├── frontend.md                        # client: stack, design (tokens/palette/typography/components), architecture, screens, state, quality
    └── api.md                             # EXTERNAL public contract (only per gate): every resource and endpoint in this one file
```

## Document Templates

### docs/02-requisitos-del-producto.md

Product requirements written in plain language, **without technologies** (no languages, frameworks, libraries, database engines, servers or infrastructure — those live in `modules/backend.md`, `modules/db.md` and `modules/frontend.md`). EVERY fact must come from the generated specs tree (modules, screens, endpoints, entities, integrations): never invent anything. Write it in the project's language. Use this exact section structure:

1. **Introducción** — qué es el sistema (pitch de 2-3 párrafos) y "¿Qué resuelve?" (lista de beneficios concretos en lenguaje simple).
2. **Visión General del Sistema** — las grandes etapas del ciclo de vida del sistema (numeradas, de punta a punta) + tabla de roles: `Rol` | `¿Qué puede hacer?`.
3. **Cómo está organizado el sistema** — en términos simples de producto: qué partes tiene y qué hace cada una (sin nombrar tecnologías ni patrones técnicos).
4. **Base de Datos** — entidades agrupadas por tema (tabla: `Grupo` | `Tablas/entidades que incluye`) + "algunas reglas importantes": identificadores, timestamps, borrado lógico, restricciones de unicidad, siempre en lenguaje de negocio.
5. **Módulos Principales del Sistema** — uno por módulo del árbol de specs, con descripción de negocio del qué hace (no cómo).
6. **Pantallas Principales** — agrupadas por zona (pública, autenticación, panel de cada rol) con el propósito de cada una.
7. **Autenticación y Seguridad** — mecanismo de sesión en lenguaje simple, roles y permisos, medidas de seguridad, sin nombrar tecnologías.
8. **Servicios Externos** — por integración: servicio y para qué se usa.
9. **Flujos Principales del Sistema** — por flujo clave del negocio: lista numerada de pasos en lenguaje simple, fácil de seguir.
10. **Casos de Uso por Tipo de Usuario** — por rol (incluido el visitante sin cuenta si aplica): lista de acciones principales que puede realizar.
11. **Resumen General del Sistema** — tabla resumen: `Aspecto` | `Detalle` (cantidad de módulos, pantallas, endpoints, tablas, roles, permisos; método de pago si existe — sin tecnologías).

### docs/ files

- **01-descripcion-proyecto.md** — sections: `Qué es` (pitch), `Para quién` (actors), `Problema que resuelve`, `Funcionalidades principales` (numbered list), `Fuera de alcance`. Product description only: never mention technologies or stack.

### modules/backend.md

One file, sections in this order (omit `Integraciones` only when the project has no external services):

- **Stack** — language + version, framework, key versions, why this choice, real dev commands (from the detected package.json / project files).
- **Arquitectura y carpetas** — layers (text diagram), responsibility per layer, real folder tree, request flow step by step, patterns used (repositories, services, DTOs...).
- **API** — the complete real set of endpoints, grouped by resource in subsections (do not stop at generic CRUD when the description implies more). Per endpoint: `Método y ruta`, `Auth requerida` (role if any), `Request` (body/params/query with types), `Response 200` (shape), `Errores` (status codes + body), `Paginación` (when a list), `Ejemplo` (request/response pair).
- **Seguridad** — authentication (mechanism, token strategy), authorization (roles/permissions table), input validation, secrets (env vars list, never values), rate limiting, CORS.
- **Configuración** — table of environment variables: `Variable`, `Descripción`, `Valor por defecto`, `Obligatoria`, `Entorno` (dev/staging/prod).
- **Integraciones** — per external service: `Servicio`, `Propósito`, `Protocolo`, `Autenticación`, `Fallbacks` (what happens when it fails).
- **Testing** — framework, unit/integration/E2E targets, coverage target, commands.

### modules/db.md

One file, sections in this order (skip the whole file only under the no-persistence gate):

- **Motor y migraciones** — engine and version, connection (DSN shape, no secrets), migrations workflow, seeds, scripts (real commands).
- **Modelo de datos** — grouped by business DOMAIN (e.g. `### Catálogo`, `### Pedidos`, `### Clientes`); inside each domain, one subsection per entity with `Propósito`, `Tabla` (markdown table: column | type | nullable | default | constraints/notes), `Relaciones` (what it references and what references it), `Índices`, `Notas` (invariants, soft deletes, audit fields). The full entity set is mandatory — grouping changes layout, never completeness.
- **Relaciones** — concise summary list: A belongs to B, A has many C...
- **Enums** — every enum/constant set as a table (`Enum` | `Valores` | `Dónde se usa`); never a file per enum.
- **Flujos de datos** — data flows for the domain use cases, grouped by domain: per use case `Actor`, `Disparador`, `Flujo principal` (numbered steps touching the schema), `Datos involucrados` (entities/fields), `Alternativas y errores`, `Salida`.
- **Convenciones** — naming, timestamps, soft delete, identifier strategy.

### modules/frontend.md

One file, sections in this order (skip the whole file only under the no-client gate):

- **Stack** — framework, language, key versions, why, real commands (from package.json/app.json).
- **Diseño** — the project's design system, consumable by the design skills (they read the tokens from here):
  - `Design tokens` — semantic color roles: `base`, `surface`, `surface-elevated`, `border`, `text`, `text-secondary`, `text-muted`, `accent` (the model's ONLY brand-color input; design skills derive their scale from it) + `success`/`error`. Each role as a concrete value + usage note.
  - `Tipografía` (scale + font stack), `Espaciado`, `Radio y sombras`, `Componentes base` (list), `Iconografía`, `Modo oscuro` (when the app has it).
  - **Regla de paleta**: if the prompt describes colors in natural language (e.g. "rosa, morado y blanco", "azul marino con acentos dorados"), translate the description into concrete, coherent values for each semantic role — never leave the description unresolved, never copy palettes from other projects, and verify AA contrast on every text role.
- **Arquitectura y carpetas** — real folder tree, layers, state management (store/solution when applicable), data fetching strategy, navigation (routes/screens registry).
- **Pantallas** — one subsection per screen: `Propósito`, `Datos que muestra`, `Acciones del usuario`, `Navegación desde/hacia`, `Estados` (loading/empty/error). The full set of screens the app needs.
- **Calidad** — lint, formateo, tests (framework, targets), accesibilidad, rendimiento objetivo, comandos.

### modules/api.md

Only when the gate triggered: the complete public contract for third-party consumers in this single file, grouped by resource. Per endpoint: `Método y ruta`, `Auth`, `Request`, `Response 200`, `Errores`, `Paginación`, `Ejemplo`, plus versioning/deprecation notes. The app's own frontend still uses the API section of `modules/backend.md`.

## Execution Steps

Steps are grouped into BATCHES. Within a batch, write every file in the same turn — the files in a batch are independent. Only cross-batch dependencies are serialized. Batching is mandatory, not an optimization.

1. **Inspect.** Project root: stack markers (`.csproj`, `package.json`, `app.json`, `prisma/`, `migrations/`, `*.sql`), README, existing structure.
2. **Create directories.** `specs/`, `specs/docs/`, `specs/modules/`. Apply the gates: `modules/api.md` only when justified; skip `modules/db.md` when the project has no persistence; skip `modules/frontend.md` when there is no client; skip `modules/backend.md` when there is no server.
3. **Batch A — `docs/`.** `01-descripcion-proyecto.md` (product description, no technologies).
4. **Batch B — every module file, in parallel in ONE turn.** `modules/backend.md`, `modules/db.md` (when applicable), `modules/frontend.md` (when applicable), `modules/api.md` (only per gate). Each one complete, following its template above.
5. **Batch C — serialized, one file.** `specs/docs/02-requisitos-del-producto.md` LAST, derived from the completed tree, following its template (11 sections, no technologies): modules, DB grouping, screens, integrations, flows, use cases per role. This is the only file that must wait for everything else.
6. **Review from memory, not by re-reading.** You wrote every file in this session; verify against the Contract from what you just produced instead of re-reading the tree. Report it (table: file → purpose → sections covered), then state the recommended next step starting from the module file of the first area to build.

Every endpoint, entity, and screen in these files must come from the project description — derive the complete set, not a subset.

## Output Contract

Return the list of created paths (including `specs/docs/02-requisitos-del-producto.md`) and the module coverage. `specs/` must contain only `docs/` and `modules/`, with `modules/` holding at most `backend.md`, `db.md`, `frontend.md` and `api.md`. State the recommended next step (where to start implementation, pointing at the relevant module file). No task folders or checklists are created.

## Example Prompts

**Read at most ONE example, and only when you need it.** The four files in `examples/` total ~1400 lines; loading all of them spends a large slice of the context window on material that mostly does not apply to the project in front of you, and dilutes the instructions above. Pick by situation:

| Situation | Read this one file | Never read it if |
|-----------|-------------------|------------------|
| A full-stack project from a rich description (the common case) | `examples/02-app-finanzas-fullstack.md` — one seed vs the same app detailed screen by screen, with business rules, endpoints, DB entities and indexes, and non-functional requirements. The depth reference. (Older example: it still shows a multi-file module tree — keep its depth, not its file layout.) | — |
| A public-only landing or static site with no persistence | `examples/01-landing-pasteleria-dulce-atelier.md` — also demonstrates the "no persistence" gate | the project has a database or an API |
| An existing repo that may already have a `specs/` tree | `examples/03-pos-system.md` — reading and extending instead of overwriting; the reference for **money and tenancy invariants** (`DECIMAL` for every amount with zero float arithmetic in the frontend, `store_id` derived from the session and never from the request, immutable sales with frozen prices, stock that only changes through an inventory movement, soft-delete restricted to the catalog) | the project is greenfield |
| Writing `docs/02-requisitos-del-producto.md` and unsure of the target register | `examples/ejemplo-documentacion-cliente-cursinet.md` — plain business language, role tables, numbered flows, per-role use cases, summary table (updated to the 11-section, no-technology template) | the file's 11-section template above is already clear to you |

Use an example as a style mold, never as copyable content. A short seed always works — the skill inspects the stack and fills the structure — so **no example is required to start**. When the user asks for example prompts to create specs, point them at the `examples/` folder instead of reading them all yourself.
