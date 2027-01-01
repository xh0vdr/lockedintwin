import { describe, expect, test } from "bun:test";
import { calendarWeek, commitmentState, needsCheckin } from "../src/lib/domain/commitment";

const now = Date.parse("2027-01-01T20:00:00Z");

describe("where a commitment stands", () => {
  test("it opens exactly at the deadline, not before", () => {
    expect(commitmentState({ deadline: "2027-01-01T20:00:01Z" }, now)).toBe("active");
    expect(commitmentState({ deadline: "2027-01-01T20:00:00Z" }, now)).toBe("revealed");
  });
  test("it can wait for its start", () => {
    expect(commitmentState({ starts_at: "2027-01-02T00:00:00Z", deadline: "2027-02-01T00:00:00Z" }, now)).toBe("scheduled");
  });
});

describe("the activity calendar", () => {
  test("fills only the days something was sealed, whatever the streak", () => {
    const week = calendarWeek(["2026-12-28", "2026-12-31"], now, "UTC");
    expect(week.filter((d) => d.filled).map((d) => d.key)).toEqual(["2026-12-28", "2026-12-31"]);
    expect(week).toHaveLength(7);
  });
  test("today follows the person's timezone", () => {
    expect(calendarWeek([], now, "Asia/Karachi").at(-1)).toMatchObject({ key: "2027-01-02", today: true });
    expect(calendarWeek([], now, "America/Los_Angeles").at(-1)).toMatchObject({ key: "2027-01-01", today: true });
  });
});

describe("check-in prompts", () => {
  test("follow the chosen rhythm", () => {
    const twoDaysAgo = "2026-12-30T19:00:00Z";
    expect(needsCheckin({ checkin_every: "daily" }, twoDaysAgo, now)).toBe(true);
    expect(needsCheckin({ checkin_every: "weekly" }, twoDaysAgo, now)).toBe(false);
    expect(needsCheckin({ checkin_every: "none" }, undefined, now)).toBe(false);
  });
});
