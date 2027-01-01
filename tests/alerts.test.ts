import { describe, expect, test } from "bun:test";
import { alertUrl, describeAlert } from "../src/lib/domain/alerts";
describe("where an alert goes", () => {
  test("a group invitation leads to the invitations, not a missing page", () => {
    expect(alertUrl(describeAlert("a", "team_invite", { challenge_id: "c" }))).toBe("/circle?tab=challenges");
  });
  test("a seal leads to the commitment, without implying it is open", () => {
    expect(alertUrl(describeAlert("b", "friend_sealed", { goal_id: "g" }))).toBe("/lock/g");
  });
  test("a comment leads to Daily", () => {
    expect(alertUrl(describeAlert("c", "daily_comment", {}))).toBe("/?tab=daily");
  });
  test("a group's first receipt does not say they completed the challenge", () => {
    expect(describeAlert("d", "team_member_completed", { actor_username: "ahmad", challenge_title: "Read a book" }).body).toBe("@ahmad sealed something for “Read a book”");
  });
});
