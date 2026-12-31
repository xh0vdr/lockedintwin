import { describe, expect, test } from "bun:test";
import { sharedSealIds } from "../src/lib/domain/reveal";

const seals = [
  { id: "a", created_at: "2026-01-01T10:00:00Z", is_highlight: true },
  { id: "b", created_at: "2026-01-02T10:00:00Z", is_highlight: false },
  { id: "c", created_at: "2026-01-03T10:00:00Z", is_highlight: false },
];

describe("what friends see in a reveal", () => {
  test("Reel shares every seal", () => {
    expect([...sharedSealIds("reel", seals)]).toEqual(["a", "b", "c"]);
  });
  test("Final Drop shares only the last seal", () => {
    expect([...sharedSealIds("final", seals)]).toEqual(["c"]);
  });
  test("Highlights share only the marked seals, even when none are marked", () => {
    expect([...sharedSealIds("highlights", seals)]).toEqual(["a"]);
    expect(sharedSealIds("highlights", seals.slice(1)).size).toBe(0);
  });
});
