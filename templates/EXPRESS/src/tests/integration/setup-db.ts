// Helpers para resetear el schema de una base de test y aplicar las migraciones.
import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { Client } from "pg"

export function assertTestDatabase(url: string) {
  const dbName = new URL(url).pathname.replace(/^\//, "")
  if (!/test/i.test(dbName)) {
    throw new Error(`Refusing to reset "${dbName}": database name must contain "test"`)
  }
}

export async function resetDatabase(url: string) {
  assertTestDatabase(url)
  const migrationsDir = fileURLToPath(new URL("../../../drizzle", import.meta.url))
  const client = new Client({ connectionString: url })
  await client.connect()
  try {
    await client.query("DROP SCHEMA IF EXISTS public CASCADE")
    await client.query("CREATE SCHEMA public")
    const entries = await readdir(migrationsDir, { withFileTypes: true })
    const folders = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
    for (const folder of folders) {
      const migration = await readFile(join(migrationsDir, folder, "migration.sql"), "utf-8")
      await client.query(migration)
    }
  } finally {
    await client.end()
  }
}
