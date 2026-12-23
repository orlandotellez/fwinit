/*
 * Launch, monitor and stop the bundled fwinit Studio sidecar, exposing its
 * READY announcement (URL + session token) to the launcher UI.
 */

use std::{
    fs::{self, File, OpenOptions},
    io::{BufRead, BufReader, Write},
    path::{Path, PathBuf},
    process::{Child, ChildStdin, Command, Stdio},
    sync::{Arc, Mutex},
    thread,
    time::{Duration, Instant},
};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

const READY_PREFIX: &str = "FWINIT_STUDIO_READY ";
const READY_TIMEOUT: Duration = Duration::from_secs(30);

#[derive(Clone, Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StudioInfo {
    pub url: String,
    pub token: String,
    pub ready: bool,
    pub error: Option<String>,
}

#[derive(Default)]
pub struct SidecarState {
    info: Mutex<StudioInfo>,
    child: Mutex<Option<ChildHandle>>,
}

struct ChildHandle {
    child: Child,
    stdin: Option<ChildStdin>,
    pid: u32,
}

#[derive(Deserialize)]
struct ReadyPayload {
    url: String,
    #[serde(default)]
    token: String,
}

impl SidecarState {
    pub fn snapshot(&self) -> StudioInfo {
        self.info
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
            .clone()
    }

    fn set_error(&self, message: String) {
        let mut info = self
            .info
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        if !info.ready {
            info.error = Some(message);
        }
    }
}

pub fn launch(app: &AppHandle) {
    if let Err(error) = start(app) {
        app.state::<SidecarState>().set_error(error);
    }
}

fn projects_config_path(app: &AppHandle) -> Result<(PathBuf, Option<PathBuf>), String> {
    let legacy = app
        .path()
        .app_config_dir()
        .ok()
        .map(|dir| dir.join("projects.json"));
    let base = if cfg!(target_os = "windows") {
        std::env::var_os("APPDATA")
            .filter(|value| !value.is_empty())
            .map(PathBuf::from)
            .or_else(|| {
                app.path()
                    .home_dir()
                    .ok()
                    .map(|home| home.join("AppData").join("Roaming"))
            })
    } else {
        std::env::var_os("XDG_CONFIG_HOME")
            .filter(|value| !value.is_empty())
            .map(PathBuf::from)
            .or_else(|| app.path().home_dir().ok().map(|home| home.join(".config")))
    };
    let base = match base {
        Some(dir) => dir,
        None => app
            .path()
            .app_config_dir()
            .map_err(|error| format!("No se pudo resolver el directorio de configuración: {error}"))?,
    };
    let dir = base.join("fwinit-studio");
    fs::create_dir_all(&dir).map_err(|error| {
        format!(
            "No se pudo crear el directorio de configuración {}: {error}",
            dir.display()
        )
    })?;
    Ok((dir.join("projects.json"), legacy))
}

fn start(app: &AppHandle) -> Result<(), String> {
    let program = resolve_sidecar(app)?;
    let token = generate_token();
    let (projects_config, legacy_config) = projects_config_path(app)?;
    if !projects_config.exists() {
        if let Some(legacy) = legacy_config.filter(|path| path.is_file()) {
            let _ = fs::copy(&legacy, &projects_config);
        }
    }
    let resources_dir = resolve_resources_dir(app);
    let projects_arg = projects_config.to_string_lossy().into_owned();
    let resources_arg = resources_dir.to_string_lossy().into_owned();
    let (log_path, log) = open_log(app);

    append_log(&log, &format!("spawning {}", program.display()));
    append_log(&log, &format!("args: --desktop --projects-config {projects_arg} --resources {resources_arg}"));

    let mut child = Command::new(&program)
        .arg("--desktop")
        .arg("--token")
        .arg(&token)
        .arg("--projects-config")
        .arg(&projects_arg)
        .arg("--resources")
        .arg(&resources_arg)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| {
            format!(
                "No se pudo iniciar el sidecar {}: {error}. Verificá que el binario exista y tenga permisos de ejecución.",
                program.display()
            )
        })?;

    let stdout = child
        .stdout
        .take()
        .ok_or_else(|| "El sidecar no expuso stdout".to_string())?;
    let stderr = child
        .stderr
        .take()
        .ok_or_else(|| "El sidecar no expuso stderr".to_string())?;
    let stdin = child.stdin.take();
    let pid = child.id();

    {
        let state = app.state::<SidecarState>();
        let mut slot = state
            .child
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        *slot = Some(ChildHandle { child, stdin, pid });
    }

    let stderr_log = Arc::clone(&log);
    thread::spawn(move || {
        for line in BufReader::new(stderr).lines().map_while(Result::ok) {
            append_log(&stderr_log, &format!("[stderr] {line}"));
        }
    });

    let stdout_app = app.clone();
    let stdout_log = Arc::clone(&log);
    let fallback_token = token.clone();
    let log_label = log_path.display().to_string();
    thread::spawn(move || {
        let mut announced = false;
        for line in BufReader::new(stdout).lines().map_while(Result::ok) {
            append_log(&stdout_log, &line);
            let Some(rest) = line.strip_prefix(READY_PREFIX) else {
                continue;
            };
            match serde_json::from_str::<ReadyPayload>(rest.trim()) {
                Ok(payload) => {
                    let state = stdout_app.state::<SidecarState>();
                    let mut info = state
                        .info
                        .lock()
                        .unwrap_or_else(|poisoned| poisoned.into_inner());
                    info.url = payload.url;
                    info.token = if payload.token.is_empty() {
                        fallback_token.clone()
                    } else {
                        payload.token
                    };
                    info.ready = true;
                    info.error = None;
                    announced = true;
                }
                Err(error) => {
                    stdout_app.state::<SidecarState>().set_error(format!(
                        "El sidecar anunció {READY_PREFIX} con JSON inválido: {error}"
                    ));
                    return;
                }
            }
        }
        let state = stdout_app.state::<SidecarState>();
        if !announced {
            state.set_error(format!(
                "El sidecar terminó antes de anunciar {READY_PREFIX}. Revisá el log en {log_label}."
            ));
        }
    });

    let timeout_app = app.clone();
    thread::spawn(move || {
        thread::sleep(READY_TIMEOUT);
        let state = timeout_app.state::<SidecarState>();
        let ready = state
            .info
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
            .ready;
        if !ready {
            state.set_error(format!(
                "El sidecar no anunció {READY_PREFIX} en {}s. Revisá el log en {}.",
                READY_TIMEOUT.as_secs(),
                log_path.display()
            ));
        }
    });

    Ok(())
}

pub fn shutdown(app: &AppHandle) {
    let Some(state) = app.try_state::<SidecarState>() else {
        return;
    };
    let taken = state
        .child
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
        .take();
    let Some(mut handle) = taken else {
        return;
    };

    drop(handle.stdin.take());
    #[cfg(unix)]
    unsafe {
        libc::kill(handle.pid as i32, libc::SIGTERM);
    }

    let deadline = Instant::now() + Duration::from_millis(800);
    loop {
        match handle.child.try_wait() {
            Ok(Some(_)) => break,
            Ok(None) => {
                if Instant::now() >= deadline {
                    let _ = handle.child.kill();
                    let _ = handle.child.wait();
                    break;
                }
                thread::sleep(Duration::from_millis(40));
            }
            Err(_) => {
                let _ = handle.child.kill();
                let _ = handle.child.wait();
                break;
            }
        }
    }
}

fn binary_name() -> &'static str {
    if cfg!(windows) {
        "fwinit-studio.exe"
    } else {
        "fwinit-studio"
    }
}

fn sidecar_candidates(app: &AppHandle) -> Vec<PathBuf> {
    let name = binary_name();
    let mut candidates = Vec::new();
    if cfg!(debug_assertions) {
        candidates.push(
            Path::new(env!("CARGO_MANIFEST_DIR"))
                .join("../../cli/dist-sidecar")
                .join(name),
        );
    }
    if let Ok(resource_dir) = app.path().resource_dir() {
        candidates.push(resource_dir.join(name));
        candidates.push(resource_dir.join("binaries").join(name));
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            candidates.push(dir.join(name));
            candidates.push(dir.join("binaries").join(name));
        }
    }
    candidates
}

fn resolve_sidecar(app: &AppHandle) -> Result<PathBuf, String> {
    if let Some(value) = std::env::var_os("FWINIT_STUDIO_SIDECAR") {
        let path = PathBuf::from(value);
        if path.is_file() {
            return Ok(path);
        }
        return Err(format!(
            "FWINIT_STUDIO_SIDECAR apunta a un archivo inexistente: {}",
            path.display()
        ));
    }
    let candidates = sidecar_candidates(app);
    if let Some(found) = candidates.iter().find(|path| path.is_file()) {
        return Ok(found.clone());
    }
    let searched = candidates
        .iter()
        .map(|path| path.display().to_string())
        .collect::<Vec<_>>()
        .join(", ");
    Err(format!(
        "No se encontró el binario del sidecar {}. Rutas esperadas: {searched}. Compilalo con `cd cli && bun run build:sidecar` o definí FWINIT_STUDIO_SIDECAR.",
        binary_name()
    ))
}

fn resolve_resources_dir(app: &AppHandle) -> PathBuf {
    let manifest_repo = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let resource_dir = app.path().resource_dir().ok();
    let mut candidates = Vec::new();
    if let Some(dir) = &resource_dir {
        candidates.push(dir.join("resources"));
        candidates.push(dir.clone());
    }
    candidates.push(manifest_repo);
    candidates
        .into_iter()
        .find(|dir| {
            dir.join("templates").is_dir()
                && dir.join("galleries").is_dir()
                && dir.join("skills").is_dir()
        })
        .or_else(|| resource_dir.map(|dir| dir.join("resources")))
        .unwrap_or_else(|| PathBuf::from("resources"))
}

fn generate_token() -> String {
    let mut bytes = [0u8; 16];
    rand::RngCore::fill_bytes(&mut rand::thread_rng(), &mut bytes);
    let mut token = String::with_capacity(32);
    for byte in bytes {
        token.push_str(&format!("{byte:02x}"));
    }
    token
}

fn open_log(app: &AppHandle) -> (PathBuf, Arc<Mutex<Option<File>>>) {
    let Ok(dir) = app.path().app_log_dir() else {
        return (PathBuf::from("(log no disponible)"), Arc::new(Mutex::new(None)));
    };
    if fs::create_dir_all(&dir).is_err() {
        return (dir.join("sidecar.log"), Arc::new(Mutex::new(None)));
    }
    let path = dir.join("sidecar.log");
    let file = OpenOptions::new()
        .create(true)
        .write(true)
        .truncate(true)
        .open(&path)
        .ok();
    (path, Arc::new(Mutex::new(file)))
}

fn append_log(log: &Arc<Mutex<Option<File>>>, line: &str) {
    let mut guard = log
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner());
    if let Some(file) = guard.as_mut() {
        let _ = writeln!(file, "{line}");
        let _ = file.flush();
    }
}
