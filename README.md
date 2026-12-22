# fwinit

![TypeScript](https://img.shields.io/badge/typescript-%233178C6.svg?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/node.js-%23339933.svg?style=for-the-badge&logo=node.js&logoColor=white)
![Fastify](https://img.shields.io/badge/fastify-%23000000.svg?style=for-the-badge&logo=fastify&logoColor=white)
![Express.js](https://img.shields.io/badge/express.js-%23404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB)
![React Native](https://img.shields.io/badge/React%20Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-1C1E24?style=for-the-badge&logo=expo&logoColor=white)
![Flutter](https://img.shields.io/badge/Flutter-02569B?style=for-the-badge&logo=flutter&logoColor=white)
![.NET 10](https://img.shields.io/badge/.NET_10-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)
![ASP.NET Core](https://img.shields.io/badge/ASP.NET_Core-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)

Repositorio de templates para scaffoldear proyectos con [fwinit CLI](https://github.com/orlandotellez/fwinit).

## Demo

![fwinit TUI: menú de inicio, plantillas, sistema de diseño con su galería, dashboard de ejemplo, skills del proyecto y resumen con árbol](docs/fwinit-demo.gif)

Sesión real del menú interactivo (`fwinit`): **Crear proyecto** → backend y frontend con su detalle y badges → sistema de diseño con paleta/tipografía reales → dashboard de ejemplo → skills del proyecto (Espacio y `a` para seleccionar destinos) → **Resumen** con ficha y árbol de directorios que se va a generar → proyecto creado.

## Instalación de la CLI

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
# Menú interactivo: crear proyecto, instalar sistema de diseño, instalar skills o abrir studio
fwinit

# Crear un solo template (backend o frontend)
fwinit fastify mi-api
fwinit aspnet mi-app
fwinit react-native mi-mobile

# Dashboard estático: sistema + app + nombre (HTML/CSS/JS sin build)
fwinit md3 barberia mi-panel
fwinit hig mi-panel --app barberia

# Sistema de diseño completo en la raíz del proyecto (8 apps + template.json)
fwinit design md3 mi-proyecto

# Crear un proyecto completo: backend + frontend (+ db incluida en el backend)
fwinit fullstack mi-proyecto

# Elegir los templates sin preguntas (modo scripting/CI)
fwinit fullstack mi-proyecto -b fastify -f react-native -p pnpm

# Sistema de diseño de referencia: copia su galería en design-system/<id>/index.html
fwinit astro mi-app --design-system md3
fwinit astro mi-app --design-system none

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
fwinit skills --global all --only create-specs,design

# Eliminar skills globales (mismos flags; interactivo pregunta qué eliminar)
fwinit skills --remove
fwinit skills --global all --remove

# Ver en el navegador las skills instaladas y las specs/ del proyecto actual (solo lectura)
fwinit studio
```

### Menú interactivo (`fwinit`)

`fwinit` sin argumentos abre el menú con la identidad del producto: el wordmark
ASCII `FWINIT`, una línea de contexto (versión, carpeta actual, cantidad de
templates y de skills globales) y las mismas preguntas de siempre con el acento
de la landing. El wordmark degrada solo: en una terminal angosta pasa a la
versión compacta, y sin color (o sin TTY) queda una única línea
`fwinit vX.Y.Z — scaffolding full stack`. Con `j` y `k` movés la selección
arriba y abajo, igual que con las flechas. Si no hay TTY y no se pasó ningún
template, imprime la ayuda y sale en vez de esperar una entrada que nunca va a
llegar.

La TUI interactiva corre en pantalla completa (buffer alternativo) durante
toda la sesión: no deja ver los comandos previos y cada fase se redibuja en el
lugar, con la cabecera (banner y contexto), el stepper y las respuestas ya
dadas fijos arriba y el prompt activo con su ayuda de teclas abajo. Al
confirmar la creación la sesión sigue en el buffer alternativo: el spinner y
los logs de creación, la tarjeta de éxito, la pregunta
`¿Instalar las skills también globalmente ...?`, la selección de destinos y la
instalación se muestran como frames recortados a la pantalla. Recién al
terminar todo se sale una sola vez del buffer alternativo y se imprime en el
scrollback normal la tarjeta final completa (árbol, próximos pasos, sistema de
diseño/dashboard/git y, si aplica, el resultado de las skills globales).
`Instalar Sistema de diseño` sigue la misma continuidad (sistema, ficha,
nombre, git, creación y skills globales dentro del buffer) e `Instalar Skills`
muestra el listado, la acción, los destinos, la ejecución y el resultado en
frames, dejando el resumen final en el scrollback normal. `Esc` en el primer
prompt de cualquiera de las dos vuelve al menú principal dentro de la misma
pantalla (con el menú redibujado limpio y la última acción resaltada): en
Sistema de diseño, `Esc` en el sistema vuelve al menú, en el nombre vuelve al
sistema y en git vuelve al nombre; en Skills, `Esc` en los destinos vuelve a la
acción (con la acción anterior como default) y `Esc` en la acción vuelve al
menú. `Abrir Studio` también corre dentro del buffer con la cabecera, el
resumen (`fwinit studio`, proyecto, skills, specs, URL y Ctrl+C) y el panel de
acción de dos columnas en frames limpios: `Abrir de nuevo en el navegador`
reabre el navegador y redibuja el panel sin salir del buffer, `Cerrar el
studio` libera el puerto, sale del buffer e imprime `✔ Studio cerrado.`, y
`Esc` cierra el servidor y vuelve al menú. `Esc` en el menú principal (o un
error) cancela la sesión: sale del buffer antes de imprimir `Cancelado.`; los
subcomandos `list`, `studio` y `design` mantienen la salida lineal, igual que
`fwinit skills` con `--global`, `--only`, `--remove`, y cualquier corrida
scripteada, sin TTY, con `--no-fullscreen` o `FWINIT_NO_FULLSCREEN=1`.

Tres flags controlan la presentación: `--no-fullscreen` desactiva la pantalla
completa (equivale a `FWINIT_NO_FULLSCREEN=1`), `--no-banner` no imprime el
wordmark, y `--no-color` apaga el color de toda la salida (equivale a
`NO_COLOR=1`).

Cada paso del flujo de creación es reversible: `Esc` vuelve al paso anterior y
conserva las respuestas ya dadas (vuelven seleccionadas en las listas y como
default en los inputs), y en el primer paso cancela la creación y sale en 0. En
el camino con flags los pasos ya respondidos no se preguntan, así que no hay a
qué volver. En los subcomandos directos `fwinit skills` y `fwinit design`, `Esc`
en el primer prompt también cancela limpio (restaura la terminal, imprime
`Cancelado.` y sale en 0); desde el menú, en cambio, `Esc` retrocede hasta el
menú principal dentro de la misma pantalla.

```bash
fwinit --no-banner        # menú sin wordmark
fwinit --no-fullscreen    # menú en salida lineal, sin pantalla completa
fwinit --no-color         # menú sin color (también vale NO_COLOR=1)
FWINIT_NO_FULLSCREEN=1 fwinit  # misma salida lineal sin pantalla completa
```

### Studio local (`fwinit studio`)

Abre un visor local de **solo lectura** en el navegador con dos cosas: las
skills que ya tenés instaladas para **OpenCode, Pi y Gentle Shell** (globales y
del proyecto), y el árbol de `specs/` del directorio donde corrés el comando,
renderizado como documentación navegable. El studio no ejecuta agentes ni
instala nada: sólo lee y muestra.

Las skills se leen dentro de la misma vista **Skills**, como las specs: el rail
izquierdo (filtro, Proyecto/Globales y grupos por agente) queda siempre visible,
la fila abierta se marca como actual y el panel derecho muestra el `SKILL.md`,
sus archivos en pestañas, los metadatos (directorio, archivo, destino, alcance,
versión, licencia, autor, archivos, tamaño y fecha) y el outline **En esta
página** si el documento tiene secciones. La lectura es una ruta del router
(`#/leer/<alcance>/<agente>/<skill>`), así que enlaces directos y atrás/adelante
del navegador funcionan; `Escape` vuelve a la lista. Los grupos por agente
arrancan cerrados y se abren con un click, igual que las carpetas del árbol de
specs.

El árbol de `specs/` marca cada archivo con un ícono según su tipo (documento
para `.md`, `.markdown` y `.txt`; imagen para `.png`, `.jpg`, `.jpeg` y
`.webp`). Al abrir una imagen, el lector la previsualiza servida de forma segura
desde `specs/` —sólo archivos regulares dentro de esa carpeta, sin SVG— con su
tamaño, fecha, **Copiar ruta** y un enlace para abrirla en otra pestaña.

La vista de skills arranca en el **alcance del proyecto**, porque eso es lo que
estás trabajando; el control `Globales` muestra todo lo instalado a nivel
usuario, y si el proyecto todavía no tiene skills propias la lista te ofrece el
salto a las globales en un click. Cada skill muestra su nombre completo en su
línea y una meta compacta con la cantidad de archivos y la versión.

```bash
fwinit studio                 # elige un puerto libre y abre el navegador
fwinit studio --port 4321     # puerto fijo
fwinit studio --no-open       # sólo imprime la URL (útil por SSH)
```

El servidor escucha **sólo en 127.0.0.1** y se cierra con `Ctrl+C`. Todas sus
rutas son de lectura (`GET`/`HEAD`): sirve el documento, `/api/meta`,
`/api/skills`, `/api/skills/files`, `/api/skills/file`, `/api/specs`,
`/api/specs/file` y `/api/specs/asset`; cualquier escritura o ruta retirada
responde 405 o 404 sin tocar el disco. Si el proyecto todavía no tiene `specs/`,
la vista de specs lo dice y el resto del studio sigue funcionando; para
crearlas, ejecutá la skill `create-specs` (o usá `/create-specs`).

La interfaz usa el mismo sistema Material Design 3 que la landing page: paleta roja (`--primary` #A62B27 en claro y #FFAFA5 en oscuro), superficies tonales, formas y elevación MD3, logo ASCII de FWINIT, tipografía del sistema sin fuentes remotas y tema claro/oscuro sincronizados por `localStorage`.


#### Editor de diseños (Design → Editor)

La tab **Design** tiene dos modos: **Ver** (sistema del proyecto + los 8 sistemas + **Mis diseños**) y **Editor**. El editor crea diseños responsive por bloques (`sección`, `contenedor`, `título`, `texto`, `botón`, `campo`, `tarjeta`, `imagen`, `divisor`) con capas, assets (subida de imágenes), inspector atado a los tokens reales del sistema de diseño elegido (paleta y tipografía), viewports escritorio/tablet/móvil, undo/redo y guardado automático en `design/<slug>/` (`design.json`, `index.html`, `styles.css`, `assets/`).

La vista previa/exportación queda en `/design-preview/<slug>/index.html`.

#### Conectar Gentle Shell GPUI y OpenCode por MCP

El Studio expone un servidor MCP local por stdio para que los agentes que ya usás en la terminal (Gentle Shell GPUI/Pi y OpenCode) entiendan el sistema de diseño del proyecto y operen sobre los diseños sin cargar claves de IA en el Studio:

```bash
fwinit studio connect            # conecta Gentle Shell/Pi y OpenCode en el proyecto
fwinit studio connect --agent opencode
fwinit studio connect --agent gentle-shell
fwinit studio mcp --project .    # servidor MCP que lanzan los agentes
```

`connect` escribe o actualiza de forma idempotente `.pi/mcp.json` (servidor `fwinit-studio` para Gentle Shell/Pi, que se lee al aceptar el proyecto como confiable), el `mcp.json` global de Gentle Shell (`~/.gentle-shell/agent/mcp.json`, con `cwd: "."` para usar el proyecto activo en cualquier sesión) y `opencode.json` del proyecto (para OpenCode), preservando el resto de la configuración. También crea o actualiza un bloque administrado en `AGENTS.md` con las instrucciones para que ambos agentes usen siempre el MCP, respeten el sistema de diseño y guarden con `write_design` sin que haga falta repetírselo en cada pedido. Reiniciá el agente o abrí una sesión nueva después de conectar.

El resumen de `fwinit studio` muestra una línea `MCP` con el estado de OpenCode y Gentle Shell/Pi (`conectado`, `configurado` o `sin conectar`); en el panel interactivo, si el MCP no está conectado aparece la acción **Conectar MCP** para escribir las configuraciones del proyecto sin salir del Studio. El MCP `fwinit-studio` entrega contexto con el sistema de diseño activo (paleta, tokens CSS, tipografía, `design/system.md` del proyecto cuando existe y archivos de `design-system/<id>/`) además de las herramientas `studio_context`, `read_design`, `read_design_file`, `read_design_system_file` y `write_design`. `write_design` valida `design/<slug>/design.json`, regenera `styles.css` con los tokens del sistema de diseño e `index.html` con la vista previa multipantalla. Si el Studio está abierto, al volver el foco al navegador recarga el diseño modificado por el agente.

### Modo interactivo

`fwinit` sin argumentos abre el menú principal en dos columnas: a la
izquierda el título y SOLO los nombres de las cuatro opciones (sin subtítulos
debajo de cada una), y a la derecha un cuadro con el detalle de la opción
resaltada que se actualiza en vivo al mover el cursor con `↑↓` o `j`/`k`:

```
? ¿Qué querés hacer?         ┌─ Detalle ─────────────────────────────┐
❯ Crear proyecto             │ Crear proyecto                        │
  Instalar Sistema de diseño │ Crea un proyecto nuevo con el stack   │
  Instalar Skills            │ que elijas.                           │
  Abrir Studio               │                                       │
                             │ • Alcance: full stack, solo backend o │
                             │   solo frontend.                      │
                             └───────────────────────────────────────┘
```

La fila activa (cursor + nombre) se pinta entera con el acento rojizo de la
marca. En terminales angostas (menos de ~78 columnas) el cuadro de detalle se
apila debajo de la lista. En pantalla completa el frame redibuja lista y
detalle juntos bajo la cabecera; con `--no-fullscreen` o
`FWINIT_NO_FULLSCREEN=1` el bloque del menú se redibuja en el lugar sin llenar
el scrollback, y sin color (`NO_COLOR`/`--no-color`) la salida queda en texto
plano determinista.

Todos los selectores del CLI usan el mismo panel de dos columnas: a la
izquierda el título y SOLO los nombres (badge/glifo + nombre, sin subtítulos ni
descripciones debajo de cada opción) y a la derecha el cuadro `Detalle` con la
información de la opción resaltada, que se actualiza en vivo al mover el cursor
con `↑↓` o `j`/`k`. La fila activa se pinta entera con el acento rojizo de la
marca (se quitan los colores internos del badge antes de acentuar); las filas
no seleccionadas conservan el color de su tecnología. En terminales angostas
el cuadro se apila debajo de la lista. Los checkboxes (destinos globales de
skills) marcan y desmarcan con `Espacio`, `a` alterna todas/ninguna y
confirman con `Enter`, con marcadores
`◉`/`○` junto al cursor; los prompts de confirmación e input (git, nombre,
layout, org de Flutter, resumen y skills globales sí/no) siguen con el tema de
inquirer porque no tienen subtítulos.

- **Crear proyecto** abre el submenú de alcance, con el nombre de cada opción a
  la izquierda y su detalle a la derecha:
  ```
  ? ¿Qué tipo de proyecto querés crear?      ┌─ Detalle ───────────────────────┐
  ❯ Full stack                               │ Crea un monorepo con backend/ + │
    Solo backend                             │ frontend/ en el mismo proyecto.  │
    Solo frontend                            │ Te pregunta primero el backend  │
                                             │ y después el frontend.          │
                                             └─────────────────────────────────┘
  ```
  El detalle explica qué crea cada alcance: monorepo backend + frontend, solo
  API o solo app (que además pregunta el sistema de diseño del proyecto y el
  dashboard de ejemplo opcional). Con argumentos o flags que ya fijan el
  proyecto (`fwinit astro mi-app`, `fwinit fullstack mi-app`) la acción es
  `Crear proyecto` y ni el menú ni el alcance se preguntan.
- **Full stack**: te pregunta primero el backend y después el frontend, luego el sistema de diseño del proyecto, y arma el monorepo completo. En la lista de templates cada opción muestra su badge y nombre, y el cuadro `Detalle` trae la descripción real del template, su runtime y su capa, más la nota de qué se pregunta después (en frontend, el sistema de diseño y el dashboard de ejemplo; en backend, que crea la API).
- **Solo backend / Solo frontend**: te pregunta el template de la capa, el nombre, el package manager y el layout. Solo frontend pregunta además el sistema de diseño del proyecto después de elegir el template. Los dashboards no se listan como frontend: se instalan con **Instalar Sistema de diseño**, con `fwinit <sistema> <app> <nombre>` o con `fwinit design <sistema> <nombre>`.
- **Sistema de diseño del proyecto**: al elegir un template de frontend (Solo frontend o Full stack, nunca dashboards ni solo backend), pregunta `¿Qué sistema de diseño querés usar?` con **Ninguno** primero y los 8 sistemas (`md3`, `hig`, `skillset`, `skeleton`, `pastel`, `console`, `fluent`, `cajora`). La lista muestra solo el badge y el nombre; el cuadro `Detalle` trae la ficha real de la galería (título, brief, paleta con swatch, hex y token, muestra tipográfica y apps) y para **Ninguno** explica que no copia nada. Si elegís uno, copia su galería a `design-system/<id>/index.html` (más `design.json` cuando existe); con **Ninguno** no copia nada. El flag `--design-system <sistema|none>` saltea la pregunta y, sin TTY y sin flag, se asume `none`.
- **Dashboard de ejemplo**: después de elegir un sistema de diseño real (nunca con **Ninguno**, nunca en dashboards ni solo backend), pregunta `¿Querés descargar un dashboard de ejemplo de <NOMBRE>?` con **Ninguno** primero y las 8 apps (`barberia`, `inventario`, `pos`, `agenda`, `restaurante`, `finanzas`, `rrhh`, `crm`). Cada app muestra su badge y nombre en la lista y, en el cuadro `Detalle`, su propósito real y el destino `design-system/<id>/dashboard/<app>/`; **Ninguno** explica que no copia nada extra. Si elegís una app, copia ese dashboard completo a `design-system/<id>/dashboard/<app>/`, al lado de la galería. El flag `--dashboard <app|none>` saltea la pregunta; sin TTY y sin flag se asume `none`, y `--dashboard <app>` necesita un sistema de diseño real (`--design-system <id>`). En `fwinit <sistema>` sin app, la lista de apps usa el mismo panel y el detalle indica el propósito y el destino en la raíz del proyecto nuevo.
- **Instalar Sistema de diseño**: elegís uno de los 8 sistemas de diseño, el nombre del proyecto y si inicializa git; copia el sistema completo (las 8 apps y `template.json`) en la raíz del proyecto nuevo y le agrega el bundle de skills. La lista de sistemas usa el mismo panel con la ficha real en el cuadro `Detalle`, y después de elegir el sistema se mantiene la ficha visual (paleta real, tipografía, brief y las 8 apps) antes de pedir el nombre.
- **Instalar Skills**: instala o elimina el bundle de skills en los destinos globales; corre en pantalla completa (listado, acción, destinos, ejecución y resultado) y al terminar deja el resumen en el scrollback normal. La acción (`Instalar / actualizar` o `Eliminar`) y los destinos usan el mismo panel: a la izquierda el nombre corto (OpenCode, Pi, Gentle Shell, Agent Skills) y a la derecha la ruta completa más qué se copia o se borra (`skills/<name>/` y el directorio de commands correspondiente). Los destinos son multi-select: `Espacio` marca o desmarca, `Enter` confirma (vacío permitido) y se muestran los marcadores `◉`/`○` junto al cursor. `Esc` en los destinos vuelve a la acción con la opción elegida como default y `Esc` en la acción vuelve al menú principal sin salir.
- **Abrir Studio**: abre el mismo studio de `fwinit studio` en el navegador dentro de la misma pantalla completa, con la cabecera, el resumen (proyecto, skills, specs y URL) y el panel de acción de dos columnas redibujados en frames limpios. `Abrir de nuevo en el navegador` vuelve a lanzar el navegador y redibuja el panel; `Cerrar el studio` cierra el servidor, sale de pantalla completa, imprime `Studio cerrado.` y sale con 0; `Esc` cierra el servidor y vuelve al menú; `Ctrl+C` cierra el servidor, restaura la terminal y sale.

Cada prompt interactivo muestra arriba un stepper con el avance del plan real (`● ─ ● ─ ○ ○ ─ ○`) y el breadcrumb de lo elegido, más una línea viva con la selección (`proyecto: mi-app · backend: Fastify · diseño: MD3 · dashboard: Punto de venta`). En una terminal sin color se imprime en texto plano y sin TTY no se muestra.

Todos los selectores (alcance, templates backend/frontend, sistemas de diseño de proyecto y de `fwinit design`, dashboards de ejemplo y apps, package manager, acción de skills, destinos globales y acción del studio) usan el mismo layout: a la izquierda SOLO los nombres con iconos Unicode y fallback ASCII (sin Nerd Font ni emoji), sin subtítulos ni descripciones debajo de cada opción, y a la derecha el cuadro `Detalle` con la información real de la opción resaltada. El color truecolor lo degrada chalk a 256/16 o a texto plano con `--no-color`/`NO_COLOR`; la fila seleccionada se pinta entera con el acento rojizo de la marca (glifo, marcador y nombre, quitando antes el color interno del badge), y las no seleccionadas conservan el color de su tecnología. La ficha de sistema de diseño usa una instantánea embebida de las galerías reales (paleta con swatch, hex y token, tipografía, título/brief y apps) para funcionar en la CLI instalada sin repo ni galerías en disco; cuando el repo local tiene la galería legible, parsea sus CSS custom properties en vivo. Un sistema sin datos vivos ni embebidos lo dice explícitamente.

Antes del **Resumen**, después de git, el flujo pregunta `¿Querés que el proyecto incluya las Skills?` (default sí). Si respondés que sí, un selector múltiple pregunta `¿Para qué agentes querés incluir las Skills en el proyecto?` con **OpenCode** (`.opencode/`: `skills/<name>/` y `command/<name>.md`), **Pi** (`.pi/`: `skills/<name>/` y `commands/<name>.md`) y **Gentle Shell** (`.agents/`: `skills/<name>/` y `commands/<name>.md`, ubicación estándar Agent Skills que lee Gentle Shell y agentes compatibles). `Espacio` marca o desmarca la fila activa, `a` alterna todas/ninguna y `Enter` confirma; el panel de detalle muestra las rutas de cada destino. Si respondés que no (o no queda ningún destino marcado), no se instala el bundle y no se crean `.opencode/`, `.pi/` ni `.agents/`. El flag `--project-skills <all|none|lista>` (`opencode`, `pi`, `gentle-shell`; también `gs`/`gentle` como alias) saltea ambas preguntas y aplica la selección; en modo scripting/CI sin flag el default es `all`. Con `--git`/`--no-git` o sin TTY no hay prompts. Lo mismo aplica a `fwinit design` cuando se pasa el flag.

Antes de crear el proyecto en modo interactivo aparece el paso **Resumen**: en terminales anchas (≥ ~78 columnas) se muestra en dos columnas, a la izquierda la ficha del proyecto (nombre, stack con badges, sistema de diseño o **ninguno**, dashboard de ejemplo o **ninguno**, layout, git, skills elegidas o **ninguna**, destino `./<nombre>` y la ficha real del sistema de diseño cuando aplica) y a la derecha un cuadro con título `Árbol de directorios que se va a generar` con el árbol proyectado de carpetas y archivos (solo los directorios de skills elegidos), recortado a las filas disponibles con aviso de continuación. En terminales angostas (< ~78 columnas) la ficha se apila arriba y el cuadro del árbol queda debajo con su título. Luego sigue la confirmación `¿Crear el proyecto?` (default sí). `Esc` o rechazar la confirmación vuelven al paso anterior sin crear nada. Con `--git` o `--no-git` el flujo es scripteado, así que el resumen y la pregunta de skills globales no se muestran.

Al terminar, la salida final es una tarjeta prolija con el título con badge, `Proyecto creado en ./<nombre>`, el árbol compacto, los próximos pasos (`cd`, install y dev según el template y el package manager) y el atajo `fwinit studio → tab Design`.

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

### Sistemas de diseño completos (`fwinit design`)

Los 8 sistemas de diseño (`md3`, `hig`, `skillset`, `skeleton`, `pastel`, `console`, `fluent` y `cajora`) también se descargan enteros en la raíz del proyecto nuevo con un solo comando:

```bash
fwinit design md3 mi-proyecto
fwinit design console mi-panel --git
fwinit design fluent mi-app --no-git
```

- Copia el sistema de diseño **completo** en la raíz del proyecto: las 8 apps (`barberia`, `inventario`, `pos`, `agenda`, `restaurante`, `finanzas`, `rrhh` y `crm`) más el `template.json` del sistema, sin carpeta de capa (`frontend/`).
- `--git` / `--no-git` deciden si inicializa el repositorio git en la raíz, sin preguntar.
- En el menú interactivo es la opción **Instalar Sistema de diseño**: pregunta el sistema, muestra la ficha visual, pide el nombre del proyecto y git, y le agrega el bundle de skills del proyecto.
- `fwinit <sistema> <app> <nombre>` sigue instalando **una sola app** de dashboard (por ejemplo `fwinit md3 barberia mi-panel`), con el layout plano en la raíz.

### Proyecto full stack

```bash
fwinit fullstack mi-proyecto
```

Pregunta qué backend querés (ASP.NET, Express, Fastify, Node.js Vanilla) y qué frontend (React Native). Genera:

```
mi-proyecto/
├── backend/          # API (template elegido — trae su DB: Prisma o EF)
├── frontend/         # App (template frontend elegido)
├── .gitignore        # .atl/ · odd  (.opencode/, .pi/ y .agents/ SÍ se versionan)
├── .opencode/        # Skills de OpenCode (create-specs, create-specs-from-code, create-prompt, create-design-system + biblioteca de diseño)
├── .pi/              # Mismo bundle para Pi y Gentle Shell (skills + prompt templates)
├── .agents/          # Mismo bundle para Freebuff y agentes Agent Skills
├── README.md         # Cómo correr backend y frontend
└── specs/            # La creás con /create-specs
```

Gentle Shell corre sobre Pi con un home aislado (`~/.gentle-shell/agent`), así que dentro del proyecto lee el mismo `.pi/` (skills y prompt templates) y `.agents/`. No necesita carpeta propia: el bundle de `.pi/` ya lo cubre.

La base de datos no se configura aparte: viene incluida en el template backend (Prisma en los templates JS/TS, EF Core en ASP.NET).

Para scripting o CI, elegí los templates con flags (saltean las preguntas):

```bash
fwinit fullstack mi-proyecto --backend-template fastify --frontend-template react-native --pm pnpm
# ó con atajos
fwinit fullstack mi-proyecto -b fastify -f react-native -p pnpm
# con sistema de diseño de referencia
fwinit fullstack mi-proyecto -b fastify -f astro --design-system hig --pm pnpm
```

Flags del flujo de creación: `-p, --pm <npm|pnpm|bun>`, `--backend` / `--no-backend`, `-b, --backend-template <tpl>`, `-f, --frontend-template <tpl>`, `--design-system <sistema|none>`, `--dashboard <app|none>`, `--app <slug>`, `-o, --org <domain>`, `--project-skills <all|none|opencode,pi,gentle-shell>` y `--git` / `--no-git`.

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

Igual para frontend: `fwinit astro mi-landing`, `fwinit tauri mi-dashboard`, `fwinit flutter mi-app` (o `react-native`) pregunta por `frontend/`. Los dashboards estáticos son la excepción: siempre copian la app elegida a la raíz del proyecto.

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

El único template que pide una identidad propia es Flutter: `fwinit flutter mi-app` pregunta la **organización reverse-domain** (ej. `ar.miempresa`) para armar el bundle id `ar.miempresa.mi_app` de Android, iOS, macOS y Linux. Se saltea con `-o, --org ar.miempresa`; en modo scripting/CI el default es `com.example`. Los demás templates no llevan bundle id nativo, así que no preguntan nada.

## Skills de opencode

Todo proyecto generado incluye `.opencode/skills/create-specs`, `.opencode/skills/create-specs-from-code`, `.opencode/skills/create-prompt`, `.opencode/skills/create-design-system`, sus comandos y la biblioteca de diseño completa:

- `/create-prompt <idea>` **detalla tu idea antes de generar las specs**. Toma una descripción suelta (`una tienda de floristería`) y escribe `specs/prompt.md`: el prompt módulo por módulo que escribirías a mano, con pantallas, reglas de negocio, endpoints, modelo de datos y requisitos no funcionales. Las decisiones que tu idea no define van marcadas `[PENDIENTE]` para que las revises. Después `/create-specs` lo consume.
- `/create-specs <descripción>` genera la carpeta `specs/` solo con documentación: `specs/docs/` (documentación general y el PRD en `03-requisitos-del-producto.md`) y `specs/modules/` con los módulos `backend/`, `db/` y `frontend/` en detalle. No crea tasks.
- `/create-specs-from-code` hace lo mismo pero sobre un proyecto que **ya existe**: lee el código real y documenta lo que hay. Cada entidad, endpoint, pantalla y tabla queda con su path, y `tasks/` contiene la deuda y los huecos que encuentra (tests faltantes, validación ausente, endpoints sin auth). No inventa nada.
- `/create-specs` **rutea solo**: si el proyecto ya tiene código con historia de git, pregunta cuál de las dos querés. Si es un scaffold recién generado, va directo a modo proyecto nuevo.
- `/create-design-system [slug]` lee el diseño real de un proyecto Astro, Flutter, React Native o Tauri (tokens, tema, componentes y pantallas) y genera o actualiza `design-system/<slug>/index.html` + `design.json` con su galería autocontenida. Se ve en la pestaña **Design** del studio como "Este proyecto".
- `skills/design/` — biblioteca de diseño: 6 estilos curados listos para usar — `dark-luxury`, `docs-starship`, `minimal-dashboard`, `minimal-light`, `neo-brutalist` y `glassmorphism` (cada uno con su `SKILL.md` y `DESIGN.md`) — más el catálogo search-driven `ui-ux-pro-max/`.
- `/design` y `/design-<estilo>` — comandos para aplicar un sistema de diseño: cargan la skill elegida y leen automáticamente el design system del proyecto en `specs/frontend/02-design.md`.
- `skills/design/ui-ux-pro-max/` — **catálogo de diseño search-driven** (79 estilos, 192 paletas, 74 pares tipográficos, 119 guidelines de UX, 25 tipos de gráfico y 22 stacks). Se activa sola por descripción — o con `/design-ui-ux-pro-max` — y consulta su base local offline; genera un design system completo (`MASTER.md`) o responde consultas puntuales de UX/accesibilidad. Requiere Python 3 (solo stdlib, sin pip ni red).
- La db se documenta en `specs/db/` (schemas por entidad, enums y use-cases) aunque la implementación viva en el template backend.
- Los templates y los proyectos traen `.gitignore` que excluye solo el estado local de AI (`.atl/` y `odd`). `.opencode/`, `.pi/` y `.agents/` se versionan: las skills, los commands y el design system viajan con el repo para que todo el equipo los tenga.

### Biblioteca de skills de diseño

El repo es la fuente de verdad de **skills de diseño** para opencode, una por estilo, listas para usar en cualquier proyecto:

```
skills/design/
├── dark-luxury/       # Oscuro premium: negro cálido, acentos dorados/plata, grano, glow
├── minimal-dashboard/ # UI funcional densa: paneles admin, POS, back-office (no es estilo de página)
├── minimal-light/     # Light minimal: blanco, whitespace generoso, un acento
├── neo-brutalist/     # Brutalista: sombras duras, bordes gruesos negros, colores vivos
├── glassmorphism/     # Cristal: paneles translúcidos con blur, fondos aurora
├── docs-starship/     # Docs: sitios de documentación, catálogos y landings técnicas (negro azulado, un acento eléctrico, doble tema)
├── ui-ux-pro-max/     # Catálogo search-driven + motor Python (no es un estilo fijo: se consulta)
└── commands/          # /design, /design-<estilo> y /design-ui-ux-pro-max (cargar skill + leer specs/frontend/02-design.md)
```

Cada una es una carpeta con `SKILL.md` (frontmatter + reglas y triggers de activación, inglés + español) y `DESIGN.md` (paleta, tipografía y especificación completa). Están registradas globalmente en `~/.config/opencode/opencode.json` vía `skills.paths`, así que al pedir un estilo ("hacelo dark luxury", "estilo brutalista", "efecto vidrio"...) la skill correspondiente se carga sola, en cualquier proyecto.

**Cobertura total**: cada skill declara un contrato normativo — el estilo se aplica a la **aplicación completa**: páginas públicas, landing y panel administrativo/privado, sin excepción. Si pedís un estilo y alguna vista queda sin aplicarlo, es un defecto; exígile al agente que cubra toda la app antes de dar la tarea por terminada.

Para sumar un estilo nuevo: creá la carpeta `skills/design/<estilo>/` con su `SKILL.md` (mismo nombre de carpeta en el frontmatter `name`, `description` con triggers distintivos en inglés y español), su `DESIGN.md` y un command `skills/design/commands/design-<estilo>.md`, reiniciá opencode y listo.

### Catálogo de diseño search-driven (`ui-ux-pro-max`)

Además de los 6 estilos curados de `skills/design/`, y **dentro de esa misma carpeta**, el repo vendoriza el catálogo **ui-ux-pro-max**: una base de datos consultable con 79 estilos, 192 paletas de producto, 74 pares tipográficos, 119 guidelines de UX, 105 iconos, 25 tipos de gráfico y guías de 22 stacks.

```
skills/design/ui-ux-pro-max/
├── SKILL.md      # contrato de uso, prioridades y workflow de consulta
├── scripts/      # motor de búsqueda (Python 3, solo stdlib, offline)
├── data/         # el catálogo: CSVs de estilos, colores, fuentes, UX, stacks
├── references/   # quick-reference.md (119 guidelines) y pro-rules.md (checklist de entrega)
└── NOTICE.md     # procedencia y licencia del upstream (MIT)
```

Viaja dentro de la biblioteca de diseño, así que se activa como el resto de la familia: con `/design-ui-ux-pro-max` o por su `description`. Sirve para dos cosas — **generar un design system** para una página o proyecto (`--design-system`, con diales opcionales de varianza, movimiento y densidad) y **responder consultas puntuales** (`--domain ux`, `--domain color`, `--stack nextjs`...). Cuando el proyecto ya eligió uno de los 6 estilos curados, esa skill tiene prioridad; el catálogo es para lo que no cubren.

Es la única skill del bundle con un runtime propio: **Python 3, solo librería estándar, sin red**. Si no hay `python3` en la máquina, el `SKILL.md` le indica al agente degradar a su tabla de defaults y decirlo explícitamente en vez de inventar resultados. El upstream es [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (MIT); ver `NOTICE.md` para la revisión vendorizada.

### Comandos `/design`

Para aplicar un sistema de diseño a un estilo concreto:

- `/design` — pregunta qué estilo querés aplicar y lo carga.
- `/design-dark-luxury`, `/design-minimal-dashboard`, `/design-minimal-light`, `/design-neo-brutalist`, `/design-glassmorphism`, `/design-docs-starship` — cargan directamente la skill del estilo. `minimal-dashboard` es el único que **no** es un estilo de página: es UI funcional densa para paneles admin, POS y back-office, y su propia skill descarta landings y páginas de marketing (usá `dark-luxury` para eso).
- `/design-ui-ux-pro-max` — carga el **catálogo search-driven** en vez de un estilo fijo: busca el estilo por nombre o por tipo de producto, genera el design system completo, o responde una consulta puntual de UX/accesibilidad. Requiere Python 3.

Todos leen automáticamente el design system del proyecto (`specs/frontend/02-design.md`) y lo usan como fuente de verdad (accent, paleta, tipografía, componentes); si el archivo no existe, usan los defaults de la skill y avisan. Cualquier texto después del comando se pasa como contexto extra (ej. `/design-dark-luxury rehacé el header`).

Los commands viven en `skills/design/commands/`, viajan a `.opencode/commands/` en cada proyecto generado (la CLI los copia al hacer scaffold) y también se pueden instalar globalmente en `~/.config/opencode/command/` para que funcionen en cualquier proyecto sin re-scaffold. Reiniciá opencode después de agregar o modificar un command.

### Sistema de tokens de diseño

Cada skill de diseño distingue **invariantes del sistema** (protectores, no negociables: base, superficies, textos, bordes) de **un único token de marca**: el `accent`. Todos los valores derivados del accent (hover, glows, bordes accent, sombras) se **computan por fórmula** desde ese único input — así un proyecto puede traer su color sin romper la armonía del estilo.

Resolución del accent (en orden):

1. **Override en el prompt** — `/dark-luxury accent #42b872`.
2. **Design system del proyecto** — el token `accent` en `specs/frontend/02-design.md` (generado por `/create-specs`).
3. **Tokens del framework** — `tailwind.config` / variables CSS existentes.
4. **Default del sistema** — `#d4a03c`.

El modelo aplica guardrails (base oscura con luminancia < 15%, texto con contraste AA); si un valor entrante los viola, la skill lo ajusta al rango válido y lo avisa, en vez de romper el sistema. `dark-luxury` ya implementa esto; el resto de la biblioteca lo adopta en iteraciones siguientes.

### Uso Directo (sin CLI)

Si preferís clonar directamente:

```bash
git clone https://github.com/orlandotellez/fwinit.git
cd fwinit/templates/FASTIFY
# Copiar los archivos a tu proyecto
```

## Estructura

```
fwinit/
├── cli/                 # Fuente de la fwinit CLI
│   ├── src/
│   └── package.json
├── skills/
│   ├── create-specs/           # Skill embebida en los proyectos generados
│   ├── create-prompt/          # Detalla una idea de proyecto nuevo en specs/prompt.md
│   ├── create-design-system/   # Galería del sistema de diseño real del proyecto
│   └── design/                 # Biblioteca de skills de diseño (registrada vía skills.paths)
│       ├── dark-luxury/
│       ├── minimal-dashboard/
│       ├── minimal-light/
│       ├── neo-brutalist/
│       ├── glassmorphism/
│       ├── docs-starship/
│       └── commands/    # /design y /design-<estilo>
├── templates/           # Templates clasificados por capa (metadata "layer")
│   ├── ASPNET/          # API ASP.NET Core + Clean Architecture (backend)
│   ├── EXPRESS/         # API Express + Prisma + TypeScript (backend)
│   ├── FASTIFY/         # API Fastify + Prisma + TypeScript (backend)
│   ├── NODEJS-VANILLA/  # API Node.js puro + Prisma + TypeScript (backend)
│   ├── ASTRO/           # Landing estática Astro 7 (frontend)
│   ├── TAURI/           # Dashboard de escritorio Tauri 2 (frontend)
│   ├── REACT-NATIVE/    # App React Native + Expo (frontend)
│   ├── FLUTTER/         # App Flutter + Riverpod + Clean Architecture (frontend)
│   ├── MD3/             # Dashboards estáticos Material Design 3 (8 apps, frontend)
│   ├── HIG/             # Dashboards estáticos Apple HIG (8 apps, frontend)
│   ├── SKILLSET/        # Dashboards estáticos Skillset (8 apps, frontend)
│   ├── SKELETON/        # Dashboards estáticos Skeleton (8 apps, frontend)
│   ├── PASTEL/          # Dashboards estáticos Pastel (8 apps, frontend)
│   ├── CONSOLE/         # Dashboards estáticos Console (8 apps, frontend)
│   ├── FLUENT/          # Dashboards estáticos Fluent 2 (8 apps, frontend)
│   └── CAJORA/          # Dashboards estáticos Cajora (8 apps, frontend)
└── README.md
```

## Cada template incluye

- `template.json` — Metadatos para la CLI (nombre, `layer`, runtime, postInit)
- `.env.example` — Variables de entorno de ejemplo
- `.gitignore` — Archivos excluidos del tracking (incluye el estado de AI de desarrollo)
- Código fuente listo para usar

Los templates de dashboard son la excepción: no tienen `.env.example` ni build; traen `template.json` y las 8 carpetas de apps (`barberia`, `inventario`, `pos`, `agenda`, `restaurante`, `finanzas`, `rrhh`, `crm`), y el CLI copia solo la elegida.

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