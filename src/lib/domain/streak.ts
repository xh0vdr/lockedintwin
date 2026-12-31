const WEEK_MS = 7 * 86400_000;

/** Mirrors use_streak_freeze() in the database, which decides. */
export function freezeState(
  p: {
    lost_streak: number;
    streak_lost_at: string | null;
    streak_freeze_used_at: string | null;
    bonus_freezes: number;
  },
  now: number,
): { restorable: number; available: boolean } {
  const within = (iso: string | null) => !!iso && now - new Date(iso).getTime() <= WEEK_MS;
  return {
    restorable: within(p.streak_lost_at) ? p.lost_streak : 0,
    available: p.bonus_freezes > 0 || !within(p.streak_freeze_used_at),
  };
}
