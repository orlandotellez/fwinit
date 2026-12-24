/**
 * Shared quit signal thrown by interactive prompts when the user presses q,
 * so every CLI flow can exit cleanly and restore the terminal.
 */

export function createQuitError(): Error {
  const error = new Error("Salida solicitada por el usuario");
  error.name = "CliQuitError";
  return error;
}

export function isQuitError(error: unknown): boolean {
  return error instanceof Error && error.name === "CliQuitError";
}

export interface PromptKey {
  name?: string;
  ctrl?: boolean;
}

export function promptKeyAction(
  acceptsLiteralLetters: boolean,
  input: string,
  key?: PromptKey
): "escape" | "quit" | null {
  if (key?.name === "escape") return "escape";
  if (!acceptsLiteralLetters && key?.ctrl !== true && (input === "q" || input === "Q")) {
    return "quit";
  }
  return null;
}
