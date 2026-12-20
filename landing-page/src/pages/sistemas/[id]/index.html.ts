import type { APIRoute } from 'astro';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { designSystemIds } from '../../../data/dashboards';

const designRoot = resolve(process.cwd(), '..', 'material-web', 'design');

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
  if (!id) return new Response('Not found', { status: 404 });

  const dir = resolve(designRoot, `${id}-gallery`);
  const file = existsSync(dir) ? galleryFile(dir) : null;
  if (!file) return new Response('Not found', { status: 404 });

  const html = readFileSync(resolve(dir, file), 'utf-8');
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
};
