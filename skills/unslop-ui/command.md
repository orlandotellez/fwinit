---
description: Find and fix the 50 habits that make an interface look AI-generated
---

Load the `unslop-ui` skill and run it on the current project.

Pass whatever argument follows `/unslop-ui` as the scope: a screen, a route, a component or a folder. If there is none, audit every main screen at the widths people really use, in light and dark, including empty, loading and error states.

Measure positions and radii from the page instead of eyeballing, go through the five groups in order (decorate, words, hierarchy, alignment, behavior), take a second pass that only deletes, and report what changed per screen plus anything left alone on purpose.
