---
name: create-specs-from-code
description: "Trigger: create-specs-from-code, specs from code, documentar proyecto existente, código existente, especificar desde el código. Build the specs/ tree for a project that ALREADY EXISTS by reading its real code. For a NEW project use create-specs."
license: Apache-2.0
metadata:
  author: "orlandotellez"
  version: "1.0"
---

## Activation Contract

Run when invoked via `/create-specs-from-code`, or when the user asks to document/specify a codebase that already has source code. The code is the seed. Do NOT activate for a new/greenfield project — that is `create-specs`.

## Contract Inheritance

The **Spec Tree Contract** and the **Document Templates** are defined in `create-specs/SKILL.md`. READ those two sections before generating anything.

The tree shape, file naming, and per-file structure are IDENTICAL to `create-specs`. What changes is the source of truth. Inherit the contract; never restate it, never contradict it, never drift from it.

`create-specs` is documentation-only (`docs/` + `modules/`). This mode is the one that adds `specs/tasks/` for the debt and gaps found in the code, following the Task Files Template below.

## Hard Rules

- **BATCHING OBLIGATORIO — Escribe en PARALELO, en lotes** — la misma regla que `create-specs`. Este árbol es ~90 archivos; escribirlos de a uno es el mayor costo. Agrupa 5-10 archivos independientes por turno. Serializa SOLO lo que depende de un resultado previo (ej. `docs/02-requisitos-del-producto.md`).
- **CHECKLIST OBLIGATORIO antes de cada turno:**
  [ ] Identifiqué 5-10 archivos independientes
  [ ] Los agrupé en una sola llamada multi-Write
  [ ] No hay dependencias entre ellos
  [ ] Solo entonces ejecuto
- **Prohibido:** escribir 1 archivo por turno. "Un archivo por turno" duplica el tiempo de pared sin ganancia.
- Keep the specs root free of standalone documents — the same rule as `create-specs`: `docs/` is the single container, the root holds only `docs/`, `modules/`, `tasks/`. Never write a root copy of a document that lives in `docs/`.
- The CODE is the source of truth. Every entity, endpoint, screen, table, enum, env var, and integration documented MUST be found in a real file, and the file path MUST be cited inline. Never invent a single fact.
- When something is unknown, READ THE FILE. Never guess, never infer from naming conventions, never fill gaps with what a project of this shape "usually" has.
- `Estado Actual` in every task file describes real existing code with paths. It never says "Proyecto nuevo, no hay código" — there is always real code here.
- A module or file that cannot be evidenced is OMITTED, and the omission is reported with the reason. Do not pad the tree to match the contract.
- `tasks/` is DEBT AND GAPS derived from reading the code: missing tests, absent validation, unhandled errors, undocumented endpoints, missing auth, security holes, stale dependencies, TODOs. Every task cites the real file it came from.
- A product feature backlog is NOT derivable from code. Do not invent one. After the debt tasks exist, ask ONE question whether a feature backlog is also wanted.
- `docs/02-requisitos-del-producto.md` is MANDATORY, written LAST, and derived only from the generated tree — same template and same rules as `create-specs`.
- Write artifacts in the project's language with a neutral, professional register. English repos get English docs; Spanish repos get neutral Spanish — never slang.
- `specs/` only at the project root. Never overwrite an existing `specs/` tree without explicit user approval.

## Decision Gates

| Situation | Action |
|-----------|--------|
| `specs/` already exists | Ask: extend/merge the existing tree, or regenerate. Never overwrite silently |
| Code exists but is tiny (a few files, no clear layers) | Ask whether to document what exists or define what should exist — the honest answer may be the second |
| Entity exists in code but is undocumented anywhere | Document it as IS (including the missing docs) and add a task to document it |
| Legacy code with two competing implementations | Document both, mark one as legacy in `Estado Actual`, and add a task to converge them |
| Project has no persistent storage | Same gate as `create-specs`: state it in the "Fuera de alcance" section of `docs/01-descripcion-proyecto.md` and skip `modules/db.md` |
| A strong architectural decision already made in the code | Record it in `docs/02-requisitos-del-producto.md` with the evidence that forced it |

## Task Files Template

One file per feature area, following this exact structure:

```
# <Área de funcionalidad>

## Estado Actual
[What exists today — one short paragraph with real file paths.]

## Objetivo
[One sentence describing the finished behavior.]

## Alcance
- [in scope bullets]

## Fuera de alcance
- [out of scope bullets]

## Tareas
- [ ] 1. <verbo> <objeto concreto>
  - Detalle de implementación (archivos/funciones reales)
- [ ] n.

## Criterios de Done
- [ ] Comportamiento del objetivo verificable
- [ ] Tests que lo cubren
- [ ] Sin regresiones en el área
```

Rules: numbered checkboxes (the number is the execution order), each root task has a short implementation detail line under it citing the real file it came from, the checklist covers backend/db/frontend implications of the area, and the Done criteria close the loop.

## Execution Steps

Steps are grouped into BATCHES. Within a batch, write every file in the same turn. Only cross-batch dependencies are serialized. Batching is mandatory, not an optimization.

1. **Map.** Repository before writing anything: entry points, directory layout, framework and dependency manifest, routing tables, ORM/schema files, migration history, test suites, env/config files, CI config. Build the mental model first — the spec is a report of the model, not a guess.
2. **Collect evidence.** Read the modules in dependency order (config → db → backend → frontend) and record per file: path + what it does + the concrete entities, endpoints, and screens it defines.
3. **Detect the stack** exactly as `create-specs` does (`*.csproj`, `package.json`, `prisma/`, `migrations/`, `*.sql`, `app.json`) so the module content matches the real stack, and create the directories per the inherited Spec Tree Contract: `specs/{docs,modules}` (plus `specs/tasks/`). Apply the gates: `modules/api.md` only when external third-party consumers exist in code (the app's own frontend uses the API section of `modules/backend.md`); skip `modules/db.md` only when there is genuinely no persistence; skip `modules/frontend.md` when there is no client; skip `modules/backend.md` when there is no server. Group DB content by DOMAIN inside `modules/db.md`, never one file per entity.
4. **Batch A — `docs/`.** `01-descripcion-proyecto.md` (product description, no technologies), using the inherited Document Templates.
5. **Batch B — every module file, in parallel in ONE turn.** `modules/backend.md` (for its API section enumerate the endpoints that EXIST — read the actual route definitions, do not extrapolate a REST pattern to invent missing CRUD), `modules/db.md` when applicable, `modules/frontend.md` when applicable, `modules/api.md` only per gate — each complete, following the inherited Document Templates.
6. **Batch C — tasks (parallel).** `specs/tasks/README.md` plus one task file per feature area per module, following the Task Files Template: real `Estado Actual` with paths, objective, scope, numbered actionable checklist of debt/gaps, Done criteria.
7. **Batch D — serialized, one file.** `specs/docs/02-requisitos-del-producto.md` LAST, derived from the completed tree, following the inherited 11-section template (no technologies).
8. **Review from memory, not by re-reading.** You wrote every file in this session. Verify that every endpoint/entity/screen cited resolves to a real file, that no module is referenced without existing, and that `tasks/` is non-empty for every module. Report the tree and the debt areas found, then state the recommended first task file.


## Output Contract

Return the list of created paths (including `specs/docs/02-requisitos-del-producto.md`) and the module/task coverage. `specs/tasks/` must never be empty. State the next implementation step (first task file to tick). Every fact in the specs must be traceable to a file path in the repository. The tasks folder is the single tracked source of work: implementation progress is recorded by ticking the checkboxes in place.

## References

- `create-specs/SKILL.md` — normative source for the Spec Tree Contract and the Document Templates. Required reading before generating. Its tree is documentation-only; `specs/tasks/` is added only by this mode (see Task Files Template above).
- `create-specs/examples/` — output style references (including the finished `ejemplo-documentacion-cliente-cursinet.md` mold, the style model for `docs/02-requisitos-del-producto.md`). Use as a style mold, never as copyable content.
