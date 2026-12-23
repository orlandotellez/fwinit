/**
 * Instalación global del bundle: copia real sobre el filesystem en un HOME
 * aislado, para los 4 destinos reales y en los modos instalar, reinstalar y
 * desinstalar.
 */
import { describe, expect, test, beforeAll, afterAll } from "bun:test";
import { mkdtemp, rm, lstat, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  installGlobalSkills,
  uninstallGlobalSkills,
  type GlobalTargetSpec,
} from "./global-skills.js";
import { AGENT_BUNDLE } from "./agent-bundle.js";

const REPO_ROOT = join(import.meta.dir, "..", "..");
const SOLO_DESIGN_SYSTEM = AGENT_BUNDLE.filter((e) => e.dir === "create-design-system");

function destinos(home: string): GlobalTargetSpec[] {
  return [
    {
      id: "opencode",
      label: "opencode",
      root: join(home, "opencode"),
      skillsDir: "skills",
      commandsDir: "command",
    },
    {
      id: "pi",
      label: "pi",
      root: join(home, "pi"),
      skillsDir: "skills",
      commandsDir: "prompts",
    },
    {
      id: "gentle-shell",
      label: "gentle-shell",
      root: join(home, "gentle-shell"),
      skillsDir: "skills",
      commandsDir: "prompts",
    },
    { id: "agents", label: "agents", root: join(home, "agents"), skillsDir: "skills" },
  ];
}

let home: string;

beforeAll(async () => {
  home = await mkdtemp(join(tmpdir(), "fwinit-global-skills-"));
});

afterAll(async () => {
  await rm(home, { recursive: true, force: true });
});

describe("instalación global del bundle", () => {
  test("instala las skills y commands del bundle en los 4 destinos", async () => {
    const targets = destinos(join(home, "a"));
    const resultados = await installGlobalSkills(REPO_ROOT, targets, AGENT_BUNDLE);
    for (const result of resultados) {
      expect(result.error, result.error).toBeUndefined();
      expect(result.copied).toBeGreaterThan(0);
      for (const entry of AGENT_BUNDLE) {
        expect(
          (await lstat(join(result.target.root, result.target.skillsDir, entry.dir, "SKILL.md"))).isFile(),
          `${result.target.id}: falta ${entry.dir}/SKILL.md`
        ).toBe(true);
        if (result.target.commandsDir) {
          expect(
            (await lstat(join(result.target.root, result.target.commandsDir, `${entry.dir}.md`))).isFile(),
            `${result.target.id}: falta ${entry.dir}.md`
          ).toBe(true);
        }
      }
      expect(await readdir(join(result.target.root, result.target.skillsDir)).catch(() => [])).not.toContain("design");
    }
  });

  test("reinstalar refresca sin anidar carpetas", async () => {
    const targets = destinos(join(home, "b"));
    await installGlobalSkills(REPO_ROOT, targets, AGENT_BUNDLE);
    await installGlobalSkills(REPO_ROOT, targets, AGENT_BUNDLE);
    for (const target of targets) {
      expect(await readdir(join(target.root, target.skillsDir, "create-specs", "create-specs")).catch(() => null)).toBeNull();
      expect(await readdir(join(target.root, target.skillsDir, "create-design-system", "create-design-system")).catch(() => null)).toBeNull();
    }
  });

  test("desinstalar no deja restos del bundle", async () => {
    const targets = destinos(join(home, "c"));
    await installGlobalSkills(REPO_ROOT, targets, AGENT_BUNDLE);
    const resultados = await uninstallGlobalSkills(targets, AGENT_BUNDLE);
    for (const result of resultados) {
      expect(result.error, result.error).toBeUndefined();
      const restantes = await readdir(join(result.target.root, result.target.skillsDir)).catch(() => []);
      for (const entry of AGENT_BUNDLE) {
        expect(restantes).not.toContain(entry.dir);
      }
      if (result.target.commandsDir) {
        const cmds = await readdir(join(result.target.root, result.target.commandsDir)).catch(() => []);
        for (const entry of AGENT_BUNDLE) {
          expect(cmds).not.toContain(`${entry.dir}.md`);
        }
      }
    }
  });

  test("el filtro --only instala solo la skill pedida", async () => {
    const targets = [destinos(join(home, "d"))[0]];
    const resultados = await installGlobalSkills(REPO_ROOT, targets, SOLO_DESIGN_SYSTEM);
    expect(resultados[0].error).toBeUndefined();
    const skills = await readdir(join(targets[0].root, targets[0].skillsDir));
    expect(skills).toContain("create-design-system");
    expect(skills).not.toContain("create-specs");
  });
});
