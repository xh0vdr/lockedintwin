export type RevealFormat = "reel" | "collage" | "final" | "highlights";

/** One wording for each reveal style, used wherever a style is named. */
export const REVEAL_FORMATS: Record<RevealFormat, { name: string; explains: string }> = {
  reel: { name: "Reel", explains: "Every receipt, one after another, in order." },
  collage: { name: "Collage", explains: "Every receipt at once, as a wall of moments." },
  final: { name: "Final Drop", explains: "Only the last receipt you seal." },
  highlights: { name: "Highlights", explains: "Only the receipts you mark as highlights." },
};

export function revealFormat(format: string) {
  return REVEAL_FORMATS[format as RevealFormat] ?? REVEAL_FORMATS.reel;
}

type Seal = { id: string; created_at: string; is_highlight: boolean };

/**
 * Which seals friends see once a commitment is revealed.
 * The database enforces the same rule in is_seal_in_reveal(); this copy only
 * tells the owner what is shared.
 */
export function sharedSealIds(format: string, seals: Seal[]): Set<string> {
  // Collage shares what Reel shares; only the layout differs.
  if (format === "reel" || format === "collage") return new Set(seals.map((s) => s.id));
  if (format === "highlights") {
    return new Set(seals.filter((s) => s.is_highlight).map((s) => s.id));
  }
  if (format === "final") {
    const last = [...seals].sort(
      (a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id),
    ).at(-1);
    return new Set(last ? [last.id] : []);
  }
  return new Set();
}

export type CollageTile<T> = { key: string; post: T; url: string | null; attachment: number; wide: boolean };

/**
 * Lays receipts out on a two-column wall, oldest first. Each photo or video is a
 * tile; a receipt without one is a single tile. A wide tile opens every group of
 * five and closes an odd row, so the wall never has a hole.
 */
export function collageTiles<T extends { id: string; mediaUrls: string[] }>(posts: T[]): CollageTile<T>[] {
  const tiles = posts.flatMap((post) =>
    (post.mediaUrls.length ? post.mediaUrls : [null]).map((url, attachment) => ({
      key: `${post.id}-${attachment}`, post, url, attachment,
    })),
  );
  return tiles.map((tile, i) => ({
    ...tile,
    wide: i % 5 === 0 || (i === tiles.length - 1 && (i % 5) % 2 === 1),
  }));
}
