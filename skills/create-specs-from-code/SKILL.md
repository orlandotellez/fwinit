---
name: create-specs-from-code
description: "Trigger: create-specs-from-code, specs from code, documentar proyecto existente, código existente, especificar desde el código. Build the specs/ tree for a project that ALREADY EXISTS by reading its real code. Documentation only, no tasks. For a NEW project use create-specs."
license: Apache-2.0
metadata:
  author: "orlandotellez"
  version: "1.1"
---

## Activation Contract

Run when invoked via `/create-specs-from-code`, or when the user asks to document/specify a codebase that already has source code. The code is the seed. Do NOT activate for a new/greenfield project — that is `create-specs`.

## Contract Inheritance

The **Spec Tree Contract** and the **Document Templates** are defined in `create-specs/SKILL.md`. READ those two sections before generating anything.

The tree shape, file naming, and per-file structure are IDENTICAL to `create-specs`. What changes is the source of truth. Inherit the contract; never restate it, never contradict it, never drift from it.

Both skills are documentation-only: `specs/` holds exactly `docs/` and `modules/`. No `specs/tasks/`, no task files, no checklists, no backlogs, no progress trackers.

## Hard Rules

- **Minimal flat tree: 5 files (6 with `api.md`).** `specs/` holds exactly `docs/01-descripcion-proyecto.md`, `docs/02-requisitos-del-producto.md` and one file per module inside `modules/` (`backend.md`, `db.md`, `frontend.md`, plus `api.md` only when its gate triggers). Never create subfolders inside `modules/`, never split by entity, enum, domain, screen or endpoint — that grouping lives as sections inside the single module file.
- **Documentation only.** This skill never writes task checklists, progress trackers, backlogs or implementation task files. `specs/` holds exactly two folders: `docs/` and `modules/`.
- **BATCHING OBLIGATORIO — Escribe en PARALELO, en lotes** — la misma regla que `create-specs`. Agrupa todo archivo cuyo contenido no dependa de otro y ejecutalos en el MISMO turno (los archivos de `modules/` son independientes entre sí y van juntos). Serializa SOLO `docs/02-requisitos-del-producto.md`, que deriva del árbol terminado.
- **CHECKLIST OBLIGATORIO antes de cada turno:**
  [ ] Identifiqué los archivos independientes del lote
  [ ] Los agrupé en una sola llamada multi-Write
  [ ] No hay dependencias entre ellos
  [ ] Solo entonces ejecuto
- **Prohibido:** escribir 1 archivo por turno. "Un archivo por turno" duplica el tiempo de pared sin ganancia.
- Keep the specs root free of standalone documents — the same rule as `create-specs`: `docs/` is the single container, the root holds only `docs/` and `modules/`. Never write a root copy of a document that lives in `docs/`.
- The CODE is the source of truth. Every entity, endpoint, screen, table, enum, env var, and integration documented MUST be found in a real file, and the file path MUST be cited inline. Never invent a single fact.
- When something is unknown, READ THE FILE. Never guess, never infer from naming conventions, never fill gaps with what a project of this shape "usually" has.
- A module or file that cannot be evidenced is OMITTED, and the omission is reported with the reason. Do not pad the tree to match the contract.
- `docs/02-requisitos-del-producto.md` is MANDATORY, written LAST, and derived only from the generated tree — same template and same rules as `create-specs`.
- Write artifacts in the project's language with a neutral, professional register. English repos get English docs; Spanish repos get neutral Spanish — never slang.
- `specs/` only at the project root. Never overwrite an existing `specs/` tree without explicit user approval.
- Review the generated tree before reporting: `docs/` has exactly the two documents, `modules/` has `backend.md`, `db.md` (unless the no-persistence gate), `frontend.md` (unless the no-client gate) and `api.md` only when its gate triggered, and the root contains only `docs/` and `modules/`.

## Decision Gates

| Situation | Action |
|-----------|--------|
| `specs/` already exists | Ask: extend/merge the existing tree, or regenerate. Never overwrite silently |
| Code exists but is tiny (a few files, no clear layers) | Ask whether to document what exists or define what should exist — the honest answer may be the second |
| Entity exists in code but is undocumented anywhere | Document it as IS (including the missing docs) inside the matching module file, and report the gap |
| Legacy code with two competing implementations | Document both inside the matching module file and mark one as legacy there |
| Project has no persistent storage | Same gate as `create-specs`: state it in the "Fuera de alcance" section of `docs/01-descripcion-proyecto.md` and skip `modules/db.md` |
| A strong architectural decision already made in the code | Record it in the module file it belongs to with the evidence that forced it; in the PRD describe only its product effect, never the technology |
| Project has THIRD-PARTY consumers of its API | Same gate as `create-specs`: add `modules/api.md` with the complete public contract; the app's own frontend still uses the API section of `modules/backend.md` |

## Execution Steps

Steps are grouped into BATCHES. Within a batch, write every file in the same turn. Only cross-batch dependencies are serialized. Batching is mandatory, not an optimization.

1. **Map.** Repository before writing anything: entry points, directory layout, framework and dependency manifest, routing tables, ORM/schema files, migration history, test suites, env/config files, CI config. Build the mental model first — the spec is a report of the model, not a guess.
2. **Collect evidence.** Read the modules in dependency order (config → db → backend → frontend) and record per file: path + what it does + the concrete entities, endpoints, and screens it defines.
3. **Detect the stack** exactly as `create-specs` does (`*.csproj`, `package.json`, `prisma/`, `migrations/`, `*.sql`, `app.json`) so the module content matches the real stack, and create `specs/`, `specs/docs/`, `specs/modules/`. Apply the gates: `modules/api.md` only when external third-party consumers exist in code (the app's own frontend uses the API section of `modules/backend.md`); skip `modules/db.md` only when there is genuinely no persistence; skip `modules/frontend.md` when there is no client; skip `modules/backend.md` when there is no server. Group DB content by DOMAIN inside `modules/db.md`, never one file per entity.
4. **Batch A — `docs/`.** `01-descripcion-proyecto.md` (product description, no technologies), using the inherited Document Templates.
5. **Batch B — every module file, in parallel in ONE turn.** `modules/backend.md` (for its API section enumerate the endpoints that EXIST — read the actual route definitions, do not extrapolate a REST pattern to invent missing CRUD), `modules/db.md` when applicable, `modules/frontend.md` when applicable, `modules/api.md` only per gate — each complete, following the inherited Document Templates.
6. **Batch C — serialized, one file.** `specs/docs/02-requisitos-del-producto.md` LAST, derived from the completed tree, following the inherited 11-section template (no technologies).
7. **Review from memory, not by re-reading.** You wrote every file in this session. Verify that every endpoint/entity/screen cited resolves to a real file and that no module is referenced without existing. Report the tree, the evidenced omissions, and the recommended next step, pointing at the relevant module file.

## Output Contract

Return the list of created paths (including `specs/docs/02-requisitos-del-producto.md`) and the module coverage. `specs/` must contain only `docs/` and `modules/`, with `modules/` holding at most `backend.md`, `db.md`, `frontend.md` and `api.md`. State the recommended next step (where to start implementation, pointing at the relevant module file). No task folders or checklists are created. Every fact in the specs must be traceable to a file path in the repository.

## References

- `create-specs/SKILL.md` — normative source for the Spec Tree Contract and the Document Templates. Required reading before generating. Both skills share the same documentation-only tree (`docs/` + `modules/`); this mode only changes the source of truth to the existing code.
- `create-specs/examples/` — output style references (including the finished `ejemplo-documentacion-cliente-cursinet.md` mold, the style model for `docs/02-requisitos-del-producto.md`). Use as a style mold, never as copyable content.
