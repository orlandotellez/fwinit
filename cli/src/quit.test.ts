/** Contract of the shared quit key used by every interactive CLI prompt. */
import { describe, expect, test } from "bun:test";
import { isQuitError, promptKeyAction } from "./quit.js";

describe("quit key mapping", () => {
  test("q and Q request quit on non-text prompts and ctrl+q does not", () => {
    expect(promptKeyAction(false, "q", { name: "q" })).toBe("quit");
    expect(promptKeyAction(false, "Q", { name: "q" })).toBe("quit");
    expect(promptKeyAction(false, "q", { name: "q", ctrl: true })).toBeNull();
    expect(promptKeyAction(false, "x", { name: "x" })).toBeNull();
  });

  test("text inputs keep q as a literal character while escape still aborts", () => {
    expect(promptKeyAction(true, "q", { name: "q" })).toBeNull();
    expect(promptKeyAction(true, "\u001b", { name: "escape" })).toBe("escape");
    expect(promptKeyAction(false, "\u001b", { name: "escape" })).toBe("escape");
  });

  test("isQuitError recognizes the shared quit error only", () => {
    const error = new Error("bye");
    error.name = "CliQuitError";
    expect(isQuitError(error)).toBe(true);
    expect(isQuitError(new Error("bye"))).toBe(false);
  });
});
