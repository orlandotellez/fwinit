/**
 * Fullscreen session lifecycle controller.
 *
 * Enters lazily on the first frame and leaves the alternate screen exactly
 * once at the end, so every phase of an interaction shares one session.
 */
import type { ScreenController } from "./screen.js";

export interface FullscreenSession {
  readonly screen: ScreenController;
  readonly active: boolean;
  readonly ended: boolean;
  begin(): void;
  frame(lines: readonly string[]): void;
  end(): void;
}

export function createFullscreenSession(
  screen: ScreenController
): FullscreenSession {
  let ended = false;
  const session: FullscreenSession = {
    screen,
    get active() {
      return screen.active;
    },
    get ended() {
      return ended;
    },
    begin() {
      if (ended) return;
      screen.enter();
    },
    frame(lines: readonly string[]) {
      if (ended) return;
      screen.enter();
      screen.render(lines);
    },
    end() {
      if (ended) return;
      ended = true;
      screen.leave();
    },
  };
  return session;
}
