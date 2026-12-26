import { describe, expect, test } from "bun:test";
import { friendlyError, isConnectionError, OUTAGE_MESSAGE } from "../src/lib/connection-error";

describe("when the app can't reach its data", () => {
  test.each([
    { message: "error code: 1016\n" }, // what the login screen showed
    new TypeError("Failed to fetch"),
    new TypeError("Load failed"), // Safari / iPhone
    { message: "", status: 530 },
    { message: "<!DOCTYPE html><title>521: Web server is down</title>" },
    { code: "PGRST002", message: "Could not query the database for the schema cache. Retrying." },
  ])("shows plain words, not the raw error (%#)", (error) => {
    expect(friendlyError(error)).toBe(OUTAGE_MESSAGE);
  });
});

describe("when the app did get an answer", () => {
  test("a wrong password still says so", () => {
    expect(friendlyError(new Error("Invalid login credentials"))).toBe("Invalid login credentials");
  });

  test("missing rows and refused actions are not outages", () => {
    expect(isConnectionError({ code: "PGRST116", message: "0 rows", status: 406 })).toBe(false);
    expect(isConnectionError({ code: "42501", message: "violates row-level security policy" })).toBe(false);
  });
});
