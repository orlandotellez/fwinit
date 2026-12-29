/**
 * Bundle de skills: registro y plan de instalación.
 *
 * La biblioteca de estilos (`skills/design/`) se retiró del repo: el plan no
 * publica ningún command `/design*` y cada install apunta a un origen real.
 */
import { describe, expect, test } from "bun:test";
import { access, cp, mkdir, mkdtemp, rm } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { AGENT_BUNDLE, planAgentBundle, type AgentBundleEntry } from "./agent-bundle.js";

const REPO_ROOT = join(import.meta.dir, "..", "..");

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

describe("biblioteca de diseño retirada", () => {
  test("no está registrada en el bundle", () => {
    expect(AGENT_BUNDLE.some((e) => e.dir === "design")).toBe(false);
  });

  test("el plan no copia skills/design ni publica commands /design*", async () => {
    const plan = await planAgentBundle(REPO_ROOT);
    expect(plan.installs.some((i) => i.to === "skills/design" || i.to.startsWith("skills/design/"))).toBe(false);
    expect(
      plan.installs
        .filter((i) => i.to.startsWith("commands/"))
        .map((i) => i.to)
        .filter((to) => /^commands\/design/.test(to))
    ).toEqual([]);
  });

  test("cada install del plan apunta a un origen real", async () => {
    const plan = await planAgentBundle(REPO_ROOT);
    for (const item of plan.installs) {
      expect(
        await exists(item.from),
        `el plan copia un origen inexistente: ${item.from}`
      ).toBe(true);
    }
  });

  test("los extras de carpeta preexistentes siguen siendo recursivos", async () => {
    const plan = await planAgentBundle(REPO_ROOT);
    const examples = plan.installs.find(
      (i) => i.to === "skills/create-specs/examples"
    );
    expect(examples, "create-specs/examples dejó de planificarse").toBeDefined();
    expect(examples!.recursive).toBe(true);
  });
});

describe("skill create-design-system", () => {
  test("está registrada como skill opcional del bundle", () => {
    const entry = AGENT_BUNDLE.find(
      (e): e is Extract<AgentBundleEntry, { kind: "skill" }> =>
        e.dir === "create-design-system" && e.kind === "skill"
    );
    expect(entry).toBeDefined();
    expect(entry!.required).toBe(false);
  });

  test("el plan copia SKILL.md y su command a skills/ y commands/", async () => {
    const plan = await planAgentBundle(REPO_ROOT);
    const skill = plan.installs.find(
      (i) => i.to === "skills/create-design-system/SKILL.md"
    );
    const cmd = plan.installs.find(
      (i) => i.to === "commands/create-design-system.md"
    );
    expect(skill, "no se planifica create-design-system/SKILL.md").toBeDefined();
    expect(cmd, "no se planifica /create-design-system").toBeDefined();
    expect(await exists(skill!.from)).toBe(true);
    expect(await exists(cmd!.from)).toBe(true);
  });

  test("los destinos .opencode/, .pi/ y .agents/ reciben la skill y el command", async () => {
    const plan = await planAgentBundle(REPO_ROOT);
    const destinos = [".opencode", ".pi", ".agents"];
    const scratch = await mkdtemp(join(tmpdir(), "fwinit-agent-bundle-"));
    try {
      for (const destino of destinos) {
        const root = join(scratch, destino);
        for (const dir of plan.skillDirs) {
          await mkdir(join(root, dir), { recursive: true });
        }
        for (const dir of plan.commandDirs) {
          await mkdir(join(root, dir), { recursive: true });
        }
        for (const item of plan.installs) {
          await cp(item.from, join(root, item.to), {
            recursive: item.recursive === true,
          });
        }
        expect(
          await exists(join(root, "skills", "create-design-system", "SKILL.md")),
          `${destino}: falta SKILL.md`
        ).toBe(true);
        expect(
          await exists(join(root, "commands", "create-design-system.md")),
          `${destino}: falta commands/create-design-system.md`
        ).toBe(true);
      }
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  });
});

describe("skill unslop-ui", () => {
  test("está registrada como skill opcional del bundle", () => {
    const entry = AGENT_BUNDLE.find(
      (e): e is Extract<AgentBundleEntry, { kind: "skill" }> =>
        e.dir === "unslop-ui" && e.kind === "skill"
    );
    expect(entry).toBeDefined();
    expect(entry!.required).toBe(false);
  });

  test("el plan copia SKILL.md y su command a skills/ y commands/", async () => {
    const plan = await planAgentBundle(REPO_ROOT);
    const skill = plan.installs.find(
      (i) => i.to === "skills/unslop-ui/SKILL.md"
    );
    const cmd = plan.installs.find(
      (i) => i.to === "commands/unslop-ui.md"
    );
    expect(skill, "no se planifica unslop-ui/SKILL.md").toBeDefined();
    expect(cmd, "no se planifica /unslop-ui").toBeDefined();
    expect(await exists(skill!.from)).toBe(true);
    expect(await exists(cmd!.from)).toBe(true);
  });
});
