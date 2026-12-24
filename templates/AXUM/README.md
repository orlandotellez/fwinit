# Axum + SQLx Backend Template

API REST mínima de autenticación con **Rust**, **Axum 0.8**, **SQLx 0.8** y **PostgreSQL**.

Incluye:

- Login con JWT y cookies httpOnly (`access_token` / `refresh_token`).
- Refresh token hasheado en base de datos, con rotación y `jti` único.
- Logout y perfil propio (`/auth/me`).
- Guards que validan el usuario activo y su rol contra PostgreSQL.
- CRUD administrativo de roles y usuarios.
- Protección del último administrador activo y del rol `admin`.
- Rate limit de 5 intentos por minuto en `/auth/login`.
- Migraciones automáticas y seed de desarrollo.

## Requisitos

- Rust **1.94** o superior.
- PostgreSQL 14 o superior.
- `psql` o `createdb` para crear la base (opcional si usás otro cliente).

## Configuración

1. Copiá el archivo de ejemplo y editá las variables:

```bash
cp .env.example .env
```

Variables principales:

| Variable | Descripción | Default |
| --- | --- | --- |
| `APP_ENV` | `development`, `test` o `production` | `development` |
| `PORT` | Puerto HTTP | `3000` |
| `HOST` | Interfaz de escucha | `0.0.0.0` |
| `DATABASE_URL` | URL de conexión a PostgreSQL | — (obligatoria) |
| `JWT_SECRET` | Secreto de access token (mínimo 32 caracteres) | — (obligatoria) |
| `JWT_REFRESH_SECRET` | Secreto de refresh token (mínimo 32 caracteres) | — (obligatoria) |
| `JWT_EXPIRES_IN` | Duración del access token | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Duración del refresh token | `7d` |
| `CORS_ORIGIN` | Orígenes permitidos separados por coma (`*` no permitido) | vacío |
| `COOKIE_SAMESITE` | `lax`, `strict` o `none` | `lax` |
| `TRUST_PROXY` | `true` para usar `X-Forwarded-For` en el rate limit | `false` |
| `RUN_MIGRATIONS` | Aplica migraciones al arrancar | `true` |

Los secretos deben tener al menos 32 caracteres. Si falta una variable o es inválida, el proceso no arranca y muestra el error.

## Crear la base de datos

```bash
createdb example_project
```

Asegurate de que el `DATABASE_URL` del `.env` apunte a esa base. Por ejemplo:

```env
DATABASE_URL=postgresql://usuario:password@localhost:5432/example_project
```

## Aplicar migraciones y cargar datos de ejemplo

El servidor aplica las migraciones automáticamente al arrancar si `RUN_MIGRATIONS=true`.

Para cargar los datos iniciales:

```bash
cargo run --bin seed
```

El seed crea o actualiza:

- Rol `admin` y rol `staff`.
- Usuario `admin@example.com` / `admin123`.
- Usuario `staff@example.com` / `staff123`.

> Las credenciales del seed son solo para desarrollo. Cambialas antes de usar el proyecto fuera de un entorno local.

## Ejecutar el servidor

```bash
cargo run
```

El binario por defecto es `server` (también podés usar `cargo run --bin server`). Queda escuchando en:

```text
http://localhost:3000
```

Healthcheck:

```bash
curl http://localhost:3000/health
# {"status":"ok"}
```

## Endpoints

### Autenticación

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/auth/login` | Inicia sesión. Recibe `{ "email", "password" }` y setea las cookies de sesión. |
| `POST` | `/auth/refresh` | Rota el refresh token. Lee la cookie `refresh_token` (o el body `{ "refresh_token" }` como fallback). |
| `POST` | `/auth/logout` | Revoca la sesión y limpia las cookies. |
| `GET` | `/auth/me` | Devuelve el usuario autenticado. |

### Roles y usuarios (requieren rol `admin`)

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/roles` | Lista roles (`search`, `page`, `limit`). |
| `POST` | `/roles` | Crea un rol. |
| `GET` | `/roles/{id}` | Obtiene un rol. |
| `PUT` | `/roles/{id}` | Actualiza un rol. |
| `DELETE` | `/roles/{id}` | Soft delete de un rol. |
| `GET` | `/users` | Lista usuarios (`search`, `page`, `limit`). |
| `POST` | `/users` | Crea un usuario. |
| `GET` | `/users/{id}` | Obtiene un usuario. |
| `PUT` | `/users/{id}` | Actualiza un usuario. |
| `PATCH` | `/users/{id}/active` | Activa o desactiva un usuario (`{ "is_active": true/false }`). |
| `DELETE` | `/users/{id}` | Soft delete de un usuario. |

Las respuestas de error usan el envelope:

```json
{ "code": "BAD_REQUEST", "message": "Invalid email format" }
```

## Ejemplos con curl

Login guardando cookies:

```bash
curl -i -c cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}' \
  http://localhost:3000/auth/login
```

Perfil (usa la cookie):

```bash
curl -b cookies.txt http://localhost:3000/auth/me
```

Refresh (usa la cookie `refresh_token` y rota ambas cookies):

```bash
curl -i -b cookies.txt -c cookies.txt \
  -H "Content-Type: application/json" \
  -d '{}' \
  http://localhost:3000/auth/refresh
```

Listar roles:

```bash
curl -b cookies.txt http://localhost:3000/roles
```

Crear un rol:

```bash
curl -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"name":"cashier","description":"Caja"}' \
  http://localhost:3000/roles
```

Logout:

```bash
curl -i -b cookies.txt -c cookies.txt -X POST http://localhost:3000/auth/logout
```

También se acepta `Authorization: Bearer <access_token>` como alternativa a la cookie, por ejemplo para clientes que no usan cookies.

## Tests

Correr todos los tests sin base de datos (el test de integración se skipea):

```bash
cargo test
```

Correr también el test de integración contra PostgreSQL real:

```bash
createdb example_project_test

TEST_DATABASE_URL=postgresql://usuario:password@localhost:5432/example_project_test cargo test
```

El test de integración:

- Resetea el schema `public` y aplica las migraciones.
- Cubre login, cookies, `/auth/me`, rotación de refresh, refresh concurrente, logout, roles y usuarios.
- **Solo se ejecuta si `TEST_DATABASE_URL` está definida.**
- El nombre de la base debe contener `test`; si no, el test aborta para evitar borrar una base de desarrollo.

## Estructura

```text
src/
├── main.rs                  # Arranque del servidor
├── bin/seed.rs              # Seed de roles y usuarios
├── app.rs                   # Router, CORS, timeouts, fallback 404/405
├── config/                  # Entorno validado, CORS, logger, shutdown
├── error.rs                 # AppError y envelope JSON
├── state.rs                 # Pool de Postgres, config y rate limit
├── security/                # JWT, cookies, bcrypt y guards
├── validation.rs            # Extractores y validaciones HTTP
└── features/
    ├── health.rs
    ├── auth/                # Login, refresh, logout, me
    ├── roles/               # CRUD de roles
    └── users/               # CRUD de usuarios
migrations/                  # Migraciones SQLx
tests/                       # Tests HTTP, seguridad e integración
```
