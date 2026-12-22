<!-- fwinit-studio:start -->
## Diseño con fwinit Studio

Cuando el pedido sea crear, revisar o modificar un diseño del editor de fwinit Studio:

1. Usá el MCP `fwinit-studio`. Antes de tocar archivos llamá a `studio_context` para ver los diseños disponibles, el sistema de diseño activo, sus reglas de composición/responsive y `design/system.md` del proyecto; si hay un slug, llamá a `read_design` (y a `read_design_file` / `read_design_system_file` si necesitás más detalle).
2. Leé la galería completa del sistema de diseño activo con `read_design_system_gallery` (`design-system/<id>/index.html`, HTML íntegro sin truncar). Es obligatorio: `write_design` rechaza el guardado hasta que esta sesión lea la galería entera del sistema (con `read_design_system_gallery` o `read_design_system_file` con `index.html`).
3. El slug debe existir: si el usuario no tiene el diseño creado, pedile que lo cree en Studio con Nuevo diseño y elija el sistema de diseño.
4. Usá únicamente la paleta/tokens y la tipografía del sistema de diseño que devuelve el MCP. En `style` escribí colores con `var(--token)`; no inventes valores ni reemplaces el sistema de diseño.
5. Construí siempre mobile-first y verificá el diseño a 390, 820 y 1440 px.
6. Editá el documento de bloques (`section`, `container`, `heading`, `text`, `button`, `input`, `card`, `image`, `divider`) y sus pantallas (`screens` / `activeScreenId`). Mantené ids únicos.
7. Guardá siempre con `write_design` (valida `design.json` y regenera `styles.css` e `index.html`); no escribas esos archivos a mano.
8. Al terminar, respondé breve qué cambiaste y el slug; el Studio abierto recarga el diseño al volver el foco.
<!-- fwinit-studio:end -->
