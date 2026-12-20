import type { APIRoute } from 'astro';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { designSystemIds } from '../../../data/dashboards';

const here = dirname(fileURLToPath(import.meta.url));

function findDesignRoot(): string {
  const bases = [
    here,
    resolve(here, '..'),
    resolve(here, '..', '..'),
    resolve(here, '..', '..', '..'),
    resolve(here, '..', '..', '..', '..'),
    resolve(here, '..', '..', '..', '..', '..'),
    process.cwd(),
    resolve(process.cwd(), '..'),
    resolve(process.cwd(), '..', '..'),
  ];
  const candidates = bases.map((base) => resolve(base, 'material-web', 'design'));
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(
    `No se encontró material-web/design. Buscado en: ${candidates.join(', ')}`
  );
}

export function getStaticPaths(): { params: { id: string } }[] {
  return designSystemIds.map((id) => ({ params: { id } }));
}

function galleryFile(dir: string): string | null {
  const metaPath = resolve(dir, 'design.json');
  if (existsSync(metaPath)) {
    try {
      const meta = JSON.parse(readFileSync(metaPath, 'utf-8')) as {
        artboards?: { file?: unknown }[];
      };
      const candidate = meta.artboards?.[0]?.file;
      if (typeof candidate === 'string' && existsSync(resolve(dir, candidate))) {
        return candidate;
      }
    } catch {
    }
  }

  const fallback = readdirSync(dir)
    .filter((name) => /^01-galeria-.*\.html$/.test(name))
    .sort()[0];
  return fallback ?? null;
}

export const GET: APIRoute = ({ params }) => {
  const id = params.id;
  if (!id || !designSystemIds.includes(id as (typeof designSystemIds)[number])) {
    return new Response('Not found', { status: 404 });
  }

  const designRoot = findDesignRoot();
  const dir = resolve(designRoot, `${id}-gallery`);
  const file = existsSync(dir) ? galleryFile(dir) : null;
  if (!file) {
    throw new Error(`No se encontró la galería de ${id} en ${dir}`);
  }

  const html = readFileSync(resolve(dir, file), 'utf-8');
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
};
