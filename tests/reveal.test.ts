import { describe, expect, test } from "bun:test";
import { collageTiles, sharedSealIds } from "../src/lib/domain/reveal";

const seals = [
  { id: "a", created_at: "2026-01-01T10:00:00Z", is_highlight: true },
  { id: "b", created_at: "2026-01-02T10:00:00Z", is_highlight: false },
  { id: "c", created_at: "2026-01-03T10:00:00Z", is_highlight: false },
];

describe("what friends see in a reveal", () => {
  test("Reel shares every seal", () => {
    expect([...sharedSealIds("reel", seals)]).toEqual(["a", "b", "c"]);
  });
  test("Collage shares every seal, like Reel", () => {
    expect([...sharedSealIds("collage", seals)]).toEqual(["a", "b", "c"]);
  });
  test("Final Drop shares only the last seal", () => {
    expect([...sharedSealIds("final", seals)]).toEqual(["c"]);
  });
  test("Highlights share only the marked seals, even when none are marked", () => {
    expect([...sharedSealIds("highlights", seals)]).toEqual(["a"]);
    expect(sharedSealIds("highlights", seals.slice(1)).size).toBe(0);
  });
});

describe("the collage wall", () => {
  const post = (id: string, photos: number) => ({ id, mediaUrls: Array.from({ length: photos }, (_, i) => `${id}-${i}.jpg`) });
  test("shows every photo, and one tile for a receipt without any, in order", () => {
    expect(collageTiles([post("a", 2), post("b", 0), post("c", 1)]).map((t) => t.key)).toEqual(["a-0", "a-1", "b-0", "c-0"]);
  });
  test("always fills both columns", () => {
    for (let n = 1; n <= 40; n++) {
      let column = 0;
      for (const tile of collageTiles([post("x", n)])) {
        if (tile.wide) expect(column).toBe(0);
        else column = (column + 1) % 2;
      }
      expect(column).toBe(0);
    }
  });
});
