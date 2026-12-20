import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const landingRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const designRoot = process.env.FWINIT_DESIGN_SRC
  ? resolve(process.env.FWINIT_DESIGN_SRC)
  : resolve(landingRoot, '..', 'material-web', 'design');
const outRoot = resolve(landingRoot, 'public', 'sistemas');

if (!existsSync(designRoot)) {
  console.log(`sync-galleries: sin ${designRoot}; se usan las galerías ya copiadas en public/sistemas`);
  process.exit(0);
}

const galleries = readdirSync(designRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name.endsWith('-gallery'))
  .map((entry) => entry.name);

for (const folder of galleries) {
  const id = folder.slice(0, -'-gallery'.length);
  const sourceDir = resolve(designRoot, folder);
  const metaPath = resolve(sourceDir, 'design.json');
  let file = null;

  if (existsSync(metaPath)) {
    try {
      const meta = JSON.parse(readFileSync(metaPath, 'utf-8'));
      const candidate = meta.artboards?.[0]?.file;
      if (typeof candidate === 'string' && existsSync(resolve(sourceDir, candidate))) {
        file = candidate;
      }
    } catch {
    }
  }

  if (!file) {
    file = readdirSync(sourceDir)
      .filter((name) => /^01-galeria-.*\.html$/.test(name))
      .sort()[0] ?? null;
  }

  if (!file) {
    console.warn(`sync-galleries: ${folder} no tiene HTML de galería`);
    continue;
  }

  const targetDir = resolve(outRoot, id);
  rmSync(targetDir, { recursive: true, force: true });
  mkdirSync(targetDir, { recursive: true });
  cpSync(resolve(sourceDir, file), resolve(targetDir, 'index.html'));
  console.log(`sync-galleries: ${id} ← ${folder}/${file}`);
}
