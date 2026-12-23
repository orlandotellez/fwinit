<!-- fwinit-studio:start -->
## Diseño con fwinit Studio

Cuando el pedido sea crear, revisar o modificar un diseño del editor de fwinit Studio:

1. Usá el MCP `fwinit-studio`. Antes de tocar archivos llamá a `studio_context` para ver los diseños disponibles, los sistemas instalados en el proyecto (`projectSystems` e `installedInProject`), el sistema recomendado (`recommendedSystem`), sus reglas de composición/responsive, `design/system.md` del proyecto y las imágenes de referencia del shell (sidebar de escritorio y navegación móvil) que ya devuelve como bloques `image` para el sistema recomendado/activo: miralas en esa primera llamada, porque verlas ahí cuenta como leídas en la sesión. Si hay un slug, llamá a `read_design` (y a `read_design_file` / `read_design_system_file` si necesitás más detalle).
2. Si el proyecto tiene un sistema de diseño instalado (`design-system/<id>/index.html`, `projectSystems` no vacío), usá ese sistema (`recommendedSystem` o uno de `projectSystems`): nunca elijas el sistema de diseño por criterio estético ni uses uno que no esté instalado en el proyecto.
3. Leé la galería completa del sistema de diseño activo con `read_design_system_gallery` (`design-system/<id>/index.html`, HTML íntegro sin truncar). Es obligatorio: `write_design` rechaza el guardado si el diseño usa un sistema no instalado cuando el proyecto tiene alguno instalado, y hasta que esta sesión lea la galería entera del sistema (con `read_design_system_gallery` o `read_design_system_file` con `index.html`).
4. Mirá las imágenes de referencia del shell del sistema de diseño activo (sidebar de escritorio y navegación móvil): `studio_context` ya las devuelve y alcanza con verlas ahí; `read_design_system_reference` sirve para volver a leerlas (`reference/desktop-shell.png` y `reference/mobile-shell.png`). Es obligatorio: `write_design` rechaza el guardado hasta que esta sesión las haya visto todas (cuando el proyecto las tiene), y verlas en la respuesta de `studio_context` cuenta como vistas.
5. El slug debe existir: si el usuario no tiene el diseño creado, pedile que lo cree en Studio con Nuevo diseño y elija el sistema de diseño (si el proyecto tiene un sistema instalado, que elija ese).
6. Usá únicamente la paleta/tokens y la tipografía del sistema de diseño que devuelve el MCP. En `style` escribí colores con `var(--token)`; no inventes valores ni reemplaces el sistema de diseño.
7. Construí siempre mobile-first y verificá el diseño a 390, 820 y 1440 px.
8. Editá el documento de bloques (`section`, `container`, `heading`, `text`, `button`, `input`, `card`, `image`, `divider`) y sus pantallas (`screens` / `activeScreenId`). Mantené ids únicos.
9. Cuando el contrato de la galería necesita `@media` o JS reales (sidebar sticky, menú hamburguesa con `dialog`, bottom nav + FAB) los bloques no alcanzan: nunca sustituyas el contrato en silencio; guardá el diseño como HTML autocontenido con `document.html` (CSS/JS inline) y `write_design` lo escribe tal cual en `design/<slug>/index.html` con un `design.json` mínimo `{ title, html: true }`.
10. Guardá siempre con `write_design` (valida `design.json` y regenera `styles.css` e `index.html`, salvo en diseños HTML que se guardan verbatim); no escribas esos archivos a mano.
11. Al terminar, respondé breve qué cambiaste y el slug; el Studio abierto recarga el diseño al volver el foco.
<!-- fwinit-studio:end -->
