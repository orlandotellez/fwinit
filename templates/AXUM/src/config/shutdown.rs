//! Apagado ordenado: espera `SIGINT` o `SIGTERM` y devuelve qué señal llegó.

use tokio::signal;

pub const SHUTDOWN_SIGNAL_SIGINT: &str = "SIGINT";
pub const SHUTDOWN_SIGNAL_SIGTERM: &str = "SIGTERM";

pub async fn shutdown_signal() -> &'static str {
    #[cfg(unix)]
    {
        let mut terminate = match signal::unix::signal(signal::unix::SignalKind::terminate()) {
            Ok(stream) => stream,
            Err(_) => return await_interrupt().await,
        };

        tokio::select! {
            _ = await_interrupt() => SHUTDOWN_SIGNAL_SIGINT,
            _ = terminate.recv() => SHUTDOWN_SIGNAL_SIGTERM,
        }
    }

    #[cfg(not(unix))]
    {
        await_interrupt().await
    }
}

async fn await_interrupt() -> &'static str {
    let _ = signal::ctrl_c().await;
    SHUTDOWN_SIGNAL_SIGINT
}
