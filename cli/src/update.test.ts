import { describe, expect, test } from "bun:test";
import {
  detectPackageManager,
  isNewerVersion,
  runUpdate,
  updateCommandArgs,
} from "./update.js";

describe("fwinit update", () => {
  test("detecta el package manager según el path ejecutable", () => {
    expect(
      detectPackageManager("/home/user/.bun/bin/fwinit", "/home/user", "linux")
    ).toBe("bun");
    expect(
      detectPackageManager(
        "/home/user/.local/share/pnpm/global/5/node_modules/fwinit/dist/index.js",
        "/home/user",
        "linux"
      )
    ).toBe("pnpm");
    expect(
      detectPackageManager(
        "/usr/local/lib/node_modules/fwinit/dist/index.js",
        "/home/user",
        "linux"
      )
    ).toBe("npm");
    expect(
      detectPackageManager("/tmp/bin/fwinit", "/tmp/no-home", "linux")
    ).toBeUndefined();
  });

  test("arma los argumentos de actualización global para cada package manager", () => {
    expect(updateCommandArgs("npm")).toEqual(["install", "-g", "fwinit@latest"]);
    expect(updateCommandArgs("pnpm")).toEqual(["add", "-g", "fwinit@latest"]);
    expect(updateCommandArgs("bun")).toEqual(["add", "-g", "fwinit@latest"]);
  });

  test("compara versiones semver básicas", () => {
    expect(isNewerVersion("2.2.0", "2.1.5")).toBe(true);
    expect(isNewerVersion("v2.2.0", "2.1.5")).toBe(true);
    expect(isNewerVersion("2.1.5", "2.1.5")).toBe(false);
    expect(isNewerVersion("2.1.4", "2.1.5")).toBe(false);
  });

  test("no ejecuta el package manager si ya está en la última versión", async () => {
    const calls: string[][] = [];
    const logs: string[] = [];
    const result = await runUpdate({
      requestedPm: "bun",
      currentVersion: "2.1.5",
      fetchLatest: async () => "2.1.5",
      run: (command, args) => {
        calls.push([command, ...args]);
        return 0;
      },
      log: (line) => logs.push(line),
    });

    expect(result).toEqual({
      status: "up-to-date",
      exitCode: 0,
      pm: "bun",
      version: "2.1.5",
    });
    expect(calls).toEqual([]);
    expect(logs.join("\n")).toContain("ya está actualizado");
  });

  test("ejecuta la actualización global cuando hay una versión nueva", async () => {
    const calls: string[][] = [];
    const logs: string[] = [];
    const result = await runUpdate({
      requestedPm: "pnpm",
      currentVersion: "2.1.5",
      fetchLatest: async () => "2.2.0",
      run: (command, args) => {
        calls.push([command, ...args]);
        return 0;
      },
      log: (line) => logs.push(line),
    });

    expect(result).toEqual({
      status: "updated",
      exitCode: 0,
      pm: "pnpm",
      version: "2.2.0",
    });
    expect(calls).toEqual([["pnpm", "add", "-g", "fwinit@latest"]]);
    expect(logs.join("\n")).toContain("v2.2.0");
  });

  test("actualiza aunque falle la consulta de versión al registry", async () => {
    const calls: string[][] = [];
    const result = await runUpdate({
      requestedPm: "npm",
      currentVersion: "2.1.5",
      fetchLatest: async () => undefined,
      run: (command, args) => {
        calls.push([command, ...args]);
        return 0;
      },
      log: () => {},
    });

    expect(result.status).toBe("updated");
    expect(calls).toEqual([["npm", "install", "-g", "fwinit@latest"]]);
  });

  test("devuelve error claro cuando no puede detectar el package manager", async () => {
    const logs: string[] = [];
    let ran = false;
    const result = await runUpdate({
      argvPath: "/tmp/bin/fwinit",
      homeDir: "/tmp/no-home",
      platform: "linux",
      currentVersion: "2.1.5",
      fetchLatest: async () => "2.2.0",
      run: () => {
        ran = true;
        return 0;
      },
      log: (line) => logs.push(line),
    });

    expect(result.status).toBe("unknown-pm");
    expect(result.exitCode).toBe(1);
    expect(ran).toBe(false);
    expect(logs.join("\n")).toContain("--pm npm|pnpm|bun");
  });

  test("propaga el fallo del package manager", async () => {
    const logs: string[] = [];
    const result = await runUpdate({
      requestedPm: "bun",
      currentVersion: "2.1.5",
      fetchLatest: async () => "2.2.0",
      run: () => 1,
      log: (line) => logs.push(line),
    });

    expect(result.status).toBe("failed");
    expect(result.exitCode).toBe(1);
    expect(logs.join("\n")).toContain("No se pudo actualizar");
  });
});
