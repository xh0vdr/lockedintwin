import { describe, expect, test } from "bun:test";
import { freezeState } from "../src/lib/domain/streak";

const now = Date.parse("2026-01-20T12:00:00Z");
const base = {
  lost_streak: 12,
  streak_lost_at: "2026-01-19T01:00:00Z",
  streak_freeze_used_at: null,
  bonus_freezes: 0,
};

describe("streak freeze", () => {
  test("brings back a streak lost this week", () => {
    expect(freezeState(base, now)).toEqual({ restorable: 12, available: true });
  });
  test("cannot bring back a streak lost more than 7 days ago", () => {
    expect(freezeState({ ...base, streak_lost_at: "2026-01-10T00:00:00Z" }, now).restorable).toBe(0);
  });
  test("is once a week unless a bonus freeze is left", () => {
    const used = { ...base, streak_freeze_used_at: "2026-01-18T00:00:00Z" };
    expect(freezeState(used, now).available).toBe(false);
    expect(freezeState({ ...used, bonus_freezes: 1 }, now).available).toBe(true);
  });
});
