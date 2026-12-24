//! Binario del servidor: valida configuración, conecta Postgres, aplica migraciones y levanta Axum con apagado ordenado.
use std::{net::SocketAddr, path::Path, process::ExitCode, time::Duration};

use sqlx::postgres::PgPoolOptions;
use tokio::net::TcpListener;

use app::{
    app::build_router,
    config::{Config, logger, shutdown::shutdown_signal},
    state::AppState,
};

#[tokio::main]
async fn main() -> ExitCode {
    dotenvy::dotenv().ok();

    match run().await {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("error: {message}");
            ExitCode::FAILURE
        }
    }
}

async fn run() -> Result<(), String> {
    let config = Config::from_env().map_err(|error| error.to_string())?;

    logger::init(config.app_env);

    let pool = PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(10))
        .connect(&config.database_url)
        .await
        .map_err(|error| format!("could not connect to database: {error}"))?;

    if config.run_migrations {
        let migrations = sqlx::migrate::Migrator::new(Path::new("./migrations"))
            .await
            .map_err(|error| format!("could not read migrations: {error}"))?;
        migrations
            .run(&pool)
            .await
            .map_err(|error| format!("could not run migrations: {error}"))?;
    }

    let address = format!("{}:{}", config.host, config.port);
    let listener = TcpListener::bind(&address)
        .await
        .map_err(|error| format!("could not listen on {address}: {error}"))?;
    let local_address = listener
        .local_addr()
        .map_err(|error| format!("could not resolve local address: {error}"))?;

    tracing::info!(
        address = %local_address,
        env = %config.app_env,
        "server listening"
    );

    let state = AppState::new(pool.clone(), config);
    let router = build_router(state);

    axum::serve(
        listener,
        router.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .with_graceful_shutdown(async {
        let signal = shutdown_signal().await;
        tracing::info!(signal, "shutdown requested");
    })
    .await
    .map_err(|error| format!("server finished with error: {error}"))?;

    pool.close().await;
    Ok(())
}
