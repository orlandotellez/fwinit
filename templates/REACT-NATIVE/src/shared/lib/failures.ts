// Failure types and Spanish user-facing error messages shared by feature data layers.
export type FailureKind = 'network' | 'server' | 'data' | 'cache' | 'unknown';

const MESSAGES: Record<FailureKind, string> = {
  network: 'Sin conexión a internet. Inténtalo de nuevo.',
  server: 'Algo salió mal de nuestro lado. Inténtalo más tarde.',
  data: 'Recibimos datos inesperados. Inténtalo de nuevo.',
  cache: 'No se pudieron leer los datos locales.',
  unknown: 'Ocurrió un error inesperado.',
};

export function failureMessage(kind: FailureKind): string {
  return MESSAGES[kind];
}

export class ApiFailure extends Error {
  kind: FailureKind;
  statusCode?: number;

  constructor(kind: FailureKind, statusCode?: number, message?: string) {
    super(message ?? failureMessage(kind));
    this.name = 'ApiFailure';
    this.kind = kind;
    this.statusCode = statusCode;
  }
}
