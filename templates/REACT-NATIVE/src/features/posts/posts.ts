// Posts API client: fetches, validates and sorts posts with typed failures.
import { ApiFailure } from '@/src/shared/lib/failures';

export interface Post {
  id: number;
  userId: number;
  title: string;
  body: string;
}

interface RequestOptions {
  signal?: AbortSignal;
}

const API_BASE = 'https://jsonplaceholder.typicode.com';
const REQUEST_TIMEOUT_MS = 15000;

function parsePost(value: unknown): Post {
  if (typeof value !== 'object' || value === null) {
    throw new ApiFailure('data');
  }
  const record = value as Record<string, unknown>;
  const { id, userId, title, body } = record;
  if (
    typeof id !== 'number' ||
    !Number.isFinite(id) ||
    typeof userId !== 'number' ||
    !Number.isFinite(userId) ||
    typeof title !== 'string' ||
    typeof body !== 'string'
  ) {
    throw new ApiFailure('data');
  }
  return { id, userId, title, body };
}

async function requestJson(path: string, options?: RequestOptions): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const callerSignal = options?.signal;
  const forwardAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', forwardAbort, { once: true });
    }
  }

  try {
    let response: Response;
    try {
      response = await fetch(`${API_BASE}${path}`, { signal: controller.signal });
    } catch {
      throw new ApiFailure('network');
    }
    if (response.status < 200 || response.status >= 300) {
      throw new ApiFailure('server', response.status);
    }
    try {
      return await response.json();
    } catch {
      if (controller.signal.aborted) {
        throw new ApiFailure('network');
      }
      throw new ApiFailure('data');
    }
  } catch (error) {
    if (error instanceof ApiFailure) {
      throw error;
    }
    throw new ApiFailure('unknown');
  } finally {
    clearTimeout(timeoutId);
    if (callerSignal) {
      callerSignal.removeEventListener('abort', forwardAbort);
    }
  }
}

export async function fetchPosts(options?: RequestOptions): Promise<Post[]> {
  const payload = await requestJson('/posts', options);
  if (!Array.isArray(payload)) {
    throw new ApiFailure('data');
  }
  return payload.map(parsePost).sort((a, b) => b.id - a.id);
}

export async function fetchPost(id: number, options?: RequestOptions): Promise<Post> {
  const payload = await requestJson(`/posts/${id}`, options);
  return parsePost(payload);
}
