import { expect, test } from "bun:test";
import { activeDestination } from "../src/lib/navigation";

test("Circle owns friends, challenges, messages and other profiles", () => {
  for (const path of ["/circle", "/friends", "/group", "/group/123", "/messages", "/messages/123", "/u/ahmad"]) {
    expect(activeDestination(path)).toBe("/circle");
  }
});
test("Reveals belong to Drops", () => {
  expect(activeDestination("/drops")).toBe("/drops");
  expect(activeDestination("/reveal/123")).toBe("/drops");
});
test("Account screens belong to You; Seal and Vault stay independent", () => {
  for (const path of ["/profile", "/settings", "/settings/privacy", "/admin"]) expect(activeDestination(path)).toBe("/profile");
  expect(activeDestination("/create")).toBe("/create");
  expect(activeDestination("/")).toBe("/");
  expect(activeDestination("/groupish")).toBe("/");
});