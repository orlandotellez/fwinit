# fwinit Studio (escritorio Tauri 2)

Cascarón de escritorio de **fwinit Studio** hecho con Tauri 2 + React + Vite.
La app no reimplementa la UI: arranca el sidecar `fwinit-studio` (el CLI de
fwinit compilado con Bun), lee su línea `FWINIT_STUDIO_READY`, y navega el
webview a `http://127.0.0.1:<puerto>/?token=<token>`. La UI real (proyectos,
diseños, specs, MCP) la sirve el sidecar.

## Requisitos

- Node.js >= 22.12.0 y npm
- Rust estable (https://rustup.rs) con el toolchain de tu plataforma
- Bun (para compilar el sidecar): https://bun.sh
- Dependencias nativas de Tauri 2 para tu sistema (ver https://tauri.app/start/prerequisites/):
  - Linux: `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `build-essential`, `patchelf`.
  - macOS: Xcode Command Line Tools.
  - Windows: Microsoft C++ Build Tools + WebView2 (preinstalado en Windows 11).

## 1. Desarrollo (un solo paso)

```bash
cd studio
bun install
bun tauri dev
```

No hace falta compilar ni instalar el CLI aparte: el `beforeDevCommand` de Tauri
(`bun run dev:prepare`) ejecuta `scripts/prepare-sidecar.mjs`, que compila el
sidecar con `bun run build:sidecar` cuando el binario no existe o quedó viejo
respecto de `cli/src`, y lo copia a `src-tauri/binaries/fwinit-studio-<host-triple>`.
Después levanta Vite y Tauri abre la ventana, lanza el sidecar y navega a
`http://127.0.0.1:<puerto>/?token=<token>`.

Requisitos: Bun, Rust (`rustc`) y las dependencias nativas de Tauri 2 (ver
arriba). En desarrollo el lanzador busca el sidecar en este orden:
`FWINIT_STUDIO_SIDECAR`, `../cli/dist-sidecar/fwinit-studio`, y junto al
ejecutable compilado (donde `tauri dev` copia el `externalBin`). Los recursos
(`templates/`, `galleries/`, `skills/`) se usan desde la raíz del repo en dev.

## 3. Empaquetar instaladores

```bash
cd studio
npm run desktop:build      # sidecar:prepare + tauri build
```

Salida: instaladores nativos en `src-tauri/target/release/bundle/`
(deb/rpm/AppImage en Linux, .app/.dmg en macOS, .msi/.exe en Windows).

### Cómo se empaquetan sidecar y recursos

- **Sidecar**: `src-tauri/tauri.conf.json` declara
  `bundle.externalBin: ["binaries/fwinit-studio"]`. Tauri espera el binario con
  sufijo de target triple en `src-tauri/binaries/` (por eso lo prepara
  `npm run sidecar:prepare`) y lo copia junto al ejecutable de la app.
- **Recursos**: se empaquetan `templates/`, `galleries/` y `skills/` de la raíz
  del repo con el mapa de `bundle.resources`:

  ```json
  {
    "../../templates": "resources/templates",
    "../../galleries": "resources/galleries",
    "../../skills": "resources/skills"
  }
  ```

  Tauri los copia a `resources/` dentro del directorio de recursos de la app.
  Al arrancar, el lanzador pasa `--resources <dir>` apuntando a la carpeta que
  contiene `templates/`, `galleries/` y `skills/` (en desarrollo cae a la raíz
  del repo si todavía no están copiados).
- **Configuración de proyectos**: el lanzador pasa
  `--projects-config <app_config_dir>/projects.json` (en Linux típicamente
  `~/.config/dev.fwinit.studio/projects.json`).

## Updater (opcional)

`tauri-plugin-updater` está inicializado pero sin endpoint ni clave pública por
defecto: la app compila y corre sin configurar nada. Para habilitar
actualizaciones, definí estas variables **al compilar** (se leen en `build.rs`
y se inyectan en la configuración embebida de la app; nunca se commitean
secretos):

```bash
TAURI_UPDATER_ENDPOINT="https://tu-servidor/updates/{{target}}/{{current_version}}" \
TAURI_UPDATER_PUBKEY="<clave pública minisign>" \
npm run desktop:build
```

- `TAURI_UPDATER_ENDPOINT`: una o más URLs separadas por coma (se soporta el
  placeholder de Tauri `{{target}}` / `{{current_version}}`).
- `TAURI_UPDATER_PUBKEY`: clave pública minisign generada con
  `cd studio && npx tauri signer generate` (la clave privada queda fuera del
  repo y se usa solo para firmar releases).

Sin esas variables los endpoints quedan vacíos y cualquier chequeo de update
devuelve error de configuración, pero el lanzador y el Studio funcionan normal.

## Notas por plataforma

- **Linux**: requiere webkit2gtk 4.1 y GTK 3. El diálogo de carpetas usa el
  portal/GTK nativo.
- **macOS**: el bundle `.app` incluye el sidecar y los recursos; la primera vez
  puede pedir permisos de acceso a carpetas (elegidas con `pick_folder`).
- **Windows**: el sidecar se compila como `fwinit-studio.exe` y se empaqueta
  como `fwinit-studio.exe` junto al ejecutable; `npm run sidecar:prepare` le
  agrega el sufijo de triple correspondiente (`fwinit-studio-<triple>.exe`).

## Comandos Tauri expuestos

- `studio_info` → `{ url, token, ready, error }` del sidecar.
- `pick_folder` → abre el diálogo nativo de carpeta y devuelve la ruta absoluta
  (`string | null`). La UI servida por el sidecar lo invoca vía
  `window.__TAURI__` (la capability `default` permite el origen
  `http://127.0.0.1:*/*`, con parte de path para que matchee `/` y cualquier
  ruta de la UI). Como las invocaciones remotas a commands propios de la app
  requieren un permiso de app explícito, la UI usa además
  `window.__TAURI__.dialog.open` del plugin de diálogo (`dialog:allow-open`, ya
  habilitado en la capability) y cae a `pick_folder` si ese API no está
  disponible. Si el diálogo no se puede abrir, la UI lo avisa en el drawer
  para que se escriba la ruta a mano.

## Logs

Si el sidecar no arranca, la UI muestra el error y la ruta esperada del
binario. El stderr y stdout del sidecar se guardan en
`<app_log_dir>/sidecar.log` (Linux: `~/.local/share/dev.fwinit.studio/logs/`
o el directorio de logs de tu plataforma).
