export type RevealFormat = "reel" | "final" | "highlights";

type Seal = { id: string; created_at: string; is_highlight: boolean };

/**
 * Which seals friends see once a commitment is revealed.
 * The database enforces the same rule in is_seal_in_reveal(); this copy only
 * tells the owner what is shared.
 */
export function sharedSealIds(format: string, seals: Seal[]): Set<string> {
  if (format === "reel") return new Set(seals.map((s) => s.id));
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
