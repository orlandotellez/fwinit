# Express + Drizzle + PostgreSQL Backend Template

API REST con **Express 5**, **Drizzle ORM**, **PostgreSQL**, **TypeScript** y **Node** (funciona con npm, pnpm o bun).

Incluye:

- Autenticación con JWT y cookies httpOnly (`access_token` / `refresh_token`).
- Refresh token hasheado en base de datos, con rotación y `jti` único.
- Logout y perfil propio (`/auth/me`).
- Guards que validan el usuario activo y su rol contra PostgreSQL.
- CRUD de roles y usuarios con protección del último admin y del rol `admin`.
- CRUD de productos y servicios.
- Movimientos de inventario con actualización atómica de stock (`SELECT ... FOR UPDATE`).
- Rate limit global y límite de 5 intentos por minuto en `/auth/login`.
- Validación con zod, envelope de errores `{code,message}` y tests unitarios/HTTP/integración.

## Requisitos

- Node.js 20 o superior (recomendado 22+).
- PostgreSQL 14 o superior.
- npm, pnpm o bun.

## Instalación

Elegí tu package manager:

```bash
npm install
# o
pnpm install
# o
bun install
```

Los scripts usan los binarios locales (`tsx`, `vitest`, `drizzle-kit`, `tsc`), así que funcionan igual con los tres.

## Configuración

1. Copiá las variables de ejemplo:

```bash
cp .env.example .env
```

2. Variables principales:

| Variable | Descripción | Default |
| --- | --- | --- |
| `NODE_ENV` | `development`, `test` o `production` | `development` |
| `PORT` | Puerto HTTP | `3000` |
| `HOST` | Interfaz de escucha | `0.0.0.0` |
| `DATABASE_URL` | URL de conexión a PostgreSQL | — (obligatoria) |
| `JWT_SECRET` | Secreto de access token (mínimo 32 caracteres) | — (obligatoria) |
| `JWT_REFRESH_SECRET` | Secreto de refresh token (mínimo 32 caracteres) | — (obligatoria) |
| `JWT_EXPIRES_IN` | Duración del access token | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Duración del refresh token | `7d` |
| `CORS_ORIGIN` | Orígenes permitidos separados por coma (`*` no permitido) | vacío |
| `COOKIE_SAMESITE` | `lax`, `strict` o `none` | `lax` |
| `TRUST_PROXY` | `true` si estás detrás de un proxy inverso | `false` |

Los secretos deben tener al menos 32 caracteres. Si falta una variable o es inválida, el proceso no arranca y muestra el error.

## Crear la base de datos

```bash
createdb example_project_express
```

Asegurate de que `DATABASE_URL` en `.env` apunte a esa base:

```env
DATABASE_URL=postgresql://usuario:password@localhost:5432/example_project_express
```

## Migraciones y seed

Aplicar las migraciones de Drizzle:

```bash
npm run db:migrate
```

Otros comandos de base de datos:

```bash
npm run db:generate   # genera una migración a partir del schema
npm run db:push       # sincroniza el schema sin generar migración
npm run db:studio     # abre Drizzle Studio
```

Cargar los datos iniciales:

```bash
npm run seed
```

El seed crea o actualiza:

- Roles `admin` y `staff`.
- Usuarios `admin@example.com` / `admin123` y `staff@example.com` / `staff123`.
- Productos de ejemplo.

> Las credenciales del seed son solo para desarrollo. Cambialas antes de usar el proyecto fuera de un entorno local.

## Ejecutar el servidor

Modo desarrollo (hot reload con tsx):

```bash
npm run dev
```

El servidor queda escuchando en `http://localhost:3000`.

En producción:

```bash
npm run build
npm run start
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
| `GET` | `/roles/:id` | Obtiene un rol. |
| `POST` | `/roles` | Crea un rol. |
| `PUT` | `/roles/:id` | Actualiza un rol. |
| `DELETE` | `/roles/:id` | Soft delete de un rol. |
| `GET` | `/users` | Lista usuarios (`search`, `page`, `limit`). |
| `GET` | `/users/:id` | Obtiene un usuario. |
| `POST` | `/users` | Crea un usuario. |
| `PUT` | `/users/:id` | Actualiza un usuario. |
| `PATCH` | `/users/:id/active` | Activa o desactiva un usuario (`{ "is_active": true/false }`). |
| `DELETE` | `/users/:id` | Soft delete de un usuario. |

### Productos, servicios e inventario (requieren usuario autenticado)

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/products` | Lista productos (`search`, `active`, `page`, `limit`). |
| `GET` | `/products/:id` | Obtiene un producto. |
| `POST` | `/products` | Crea un producto. |
| `PUT` | `/products/:id` | Actualiza un producto. |
| `DELETE` | `/products/:id` | Soft delete de un producto. |
| `GET` | `/services` | Lista servicios (`search`, `active`, `page`, `limit`). |
| `GET` | `/services/:id` | Obtiene un servicio. |
| `POST` | `/services` | Crea un servicio. |
| `PUT` | `/services/:id` | Actualiza un servicio. |
| `DELETE` | `/services/:id` | Soft delete de un servicio. |
| `GET` | `/inventory/movements` | Lista movimientos (`product_id`, `type`, `page`, `limit`). |
| `POST` | `/inventory/movements` | Registra un movimiento (`entrada`, `salida` o `ajuste`). |
| `GET` | `/inventory/products/low-stock` | Lista productos en o por debajo de su umbral de stock. |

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

Perfil:

```bash
curl -b cookies.txt http://localhost:3000/auth/me
```

Refresh (rota cookies):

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

Crear un producto:

```bash
curl -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"name":"Coca-Cola 500ml","barcode":"7790000000011","price":1.5,"cost":1.1,"stock":50}' \
  http://localhost:3000/products
```

Registrar una salida de inventario:

```bash
curl -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"product_id":"REPLACE_WITH_PRODUCT_ID","type":"salida","quantity":2}' \
  http://localhost:3000/inventory/movements
```

Logout:

```bash
curl -i -b cookies.txt -c cookies.txt -X POST http://localhost:3000/auth/logout
```

También se acepta `Authorization: Bearer <access_token>` como alternativa a la cookie.

## Tests

Correr los tests unitarios y HTTP (el test de integración se skipea si no hay `TEST_DATABASE_URL`):

```bash
npm test
```

Correr también los tests de integración contra PostgreSQL real:

```bash
createdb example_project_express_test

TEST_DATABASE_URL=postgresql://usuario:password@localhost:5432/example_project_express_test npm test
```

O solo los de integración:

```bash
TEST_DATABASE_URL=postgresql://usuario:password@localhost:5432/example_project_express_test npm run test:db
```

Los tests de integración:

- Resetean el schema `public` y aplican las migraciones de `drizzle/`.
- Cubren concurrencia de stock y rotación/reutilización/concurrencia de refresh tokens.
- **Solo se ejecutan si `TEST_DATABASE_URL` está definida.**
- El nombre de la base debe contener `test`; si no, abortan para evitar borrar una base de desarrollo.

Otros comandos:

```bash
npm run test:watch   # Vitest en modo watch
npm run typecheck    # tsc --noEmit
npm run build        # build con tsup
```

## Estructura

```text
src/
├── server.ts                # Arranque del servidor y graceful shutdown
├── app.ts                   # Express, middlewares, CORS, rate limit, 404/errores
├── config/                  # env validado, CORS, logger, error handler, shutdown
├── core/                    # errores, normalización y validación compartida
├── db/                      # conexión Drizzle y esquemas
├── http/                    # registro de rutas
├── modules/
│   ├── auth/                # login, refresh, logout, me y guards
│   ├── roles/               # CRUD de roles
│   ├── users/               # CRUD de usuarios
│   ├── products/            # CRUD de productos
│   ├── services/            # CRUD de servicios
│   └── inventory/           # movimientos y stock
├── scripts/seed.ts          # seed de desarrollo
└── tests/                   # fakes y tests de integración
drizzle/                     # migraciones SQL de Drizzle
http/                        # colecciones de requests de ejemplo
```
