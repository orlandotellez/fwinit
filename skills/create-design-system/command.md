---
description: Create or update the project's design system gallery (design/design-system/<slug>/index.html + design.json) from the real design in the code
---

Load the `create-design-system` skill and run it on the current project.

Pass whatever argument follows `/create-design-system` as the slug hint; if there is none, derive the slug from the project name normalized to kebab-case.

Follow the skill's Hard Rules and Decision Gates exactly: read the real design sources for the detected Astro, Tauri, React Native or Flutter stack, write only `design/design-system/<slug>/`, cite every source file, and never touch existing dashboards.
