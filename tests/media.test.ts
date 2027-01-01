import { describe, expect, test } from "bun:test";
import { MAX_FILE_BYTES, mediaSignature, validateMedia } from "../src/lib/domain/media";

const bytes = (...parts: (string | number)[]) => new Uint8Array(parts.flatMap((p) => (typeof p === "number" ? [p] : [...p].map((c) => c.charCodeAt(0)))));

describe("what may be sealed", () => {
  test("files are judged by their contents", () => {
    expect(mediaSignature(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image");
    expect(mediaSignature(bytes(0, 0, 0, 24, "ftypmp42"))).toBe("video");
    expect(mediaSignature(bytes("ID3"))).toBe("audio");
    expect(mediaSignature(bytes("<html>"))).toBeNull();
  });
  test("a renamed document is refused", async () => {
    await expect(validateMedia(new File(["%PDF-1.7"], "photo.jpg", { type: "image/jpeg" }))).rejects.toThrow("not a supported");
  });
  test("a photo can't stand in for a voice note", async () => {
    await expect(validateMedia(new Blob([bytes(0xff, 0xd8, 0xff, 0xe0)]), true)).rejects.toThrow("not a supported");
  });
  test("files over 50 MB are refused", async () => {
    await expect(validateMedia({ size: MAX_FILE_BYTES + 1 } as Blob)).rejects.toThrow("50 MB");
  });
  test("a HEIC photo is explained", async () => {
    await expect(validateMedia(new Blob([bytes(0, 0, 0, 24, "ftypheic")]))).rejects.toThrow("JPG");
  });
});
