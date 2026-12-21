// Copia los dashboards estáticos de templates/<SISTEMA>/<app>/ a public/dashboards/<id>/<app>/ para servirlos en el sitio.

import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const landingRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const templatesRoot = process.env.FWINIT_TEMPLATES_SRC
  ? resolve(process.env.FWINIT_TEMPLATES_SRC)
  : resolve(landingRoot, '..', 'templates');
const outRoot = resolve(landingRoot, 'public', 'dashboards');

const systems = [
  ['MD3', 'md3'],
  ['HIG', 'hig'],
  ['SKILLSET', 'skillset'],
  ['SKELETON', 'skeleton'],
  ['PASTEL', 'pastel'],
  ['CONSOLE', 'console'],
  ['FLUENT', 'fluent'],
  ['CAJORA', 'cajora'],
];

const apps = [
  'barberia',
  'inventario',
  'pos',
  'agenda',
  'restaurante',
  'finanzas',
  'rrhh',
  'crm',
];

if (!existsSync(templatesRoot)) {
  console.log(
    `sync-dashboards: sin ${templatesRoot}; se usan las copias ya copiadas en public/dashboards`,
  );
  process.exit(0);
}

let copied = 0;

for (const [folder, id] of systems) {
  for (const app of apps) {
    const sourceDir = resolve(templatesRoot, folder, app);

    if (!existsSync(sourceDir)) {
      console.warn(`sync-dashboards: falta ${folder}/${app}`);
      continue;
    }

    const targetDir = resolve(outRoot, id, app);
    rmSync(targetDir, { recursive: true, force: true });
    mkdirSync(targetDir, { recursive: true });
    cpSync(sourceDir, targetDir, { recursive: true });
    copied += 1;
  }
}

console.log(`sync-dashboards: ${copied} dashboards copiados en public/dashboards`);
