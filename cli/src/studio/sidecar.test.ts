/** Contract of the desktop sidecar startup line and random farewell on close. */
import { describe, expect, test } from "bun:test";
import { FAREWELL_MESSAGES, pickFarewellMessage } from "./sidecar.js";

describe("sidecar farewell messages", () => {
  test("each close picks a non-empty personalized message from the list", () => {
    expect(FAREWELL_MESSAGES.length).toBeGreaterThan(1);
    for (const message of FAREWELL_MESSAGES) {
      expect(message.trim().length).toBeGreaterThan(0);
    }
    expect(pickFarewellMessage(0)).toBe(FAREWELL_MESSAGES[0]);
    expect(pickFarewellMessage(0.999)).toBe(FAREWELL_MESSAGES[FAREWELL_MESSAGES.length - 1]);
    expect(new Set(FAREWELL_MESSAGES).size).toBe(FAREWELL_MESSAGES.length);
    expect(FAREWELL_MESSAGES).toContain(pickFarewellMessage());
  });
});
