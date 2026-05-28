# 11-feature rollout plan

This is a large batch. To keep each change reviewable (and avoid one giant migration + UI rewrite), I'll ship in 3 phases. You can approve all phases or tell me to skip/reorder.

## Phase 1 — Quick wins (ship first, ~1 turn)

No new infra, pure UI/data fixes. High impact, low risk.

1. **#4 SealProgress fix** — pass `goal.created_at` into `SealedTile` → `SealProgress`, compute pct from real window instead of hardcoded 7 days.
2. **#9 Safe-area bottom nav** — replace `pb-3` with `pb-[max(0.75rem,env(safe-area-inset-bottom))]` on `BottomNav`. Add `viewport-fit=cover` to root meta.
3. **#6 Haptic on Seal** — `navigator.vibrate?.(200)` in `create.tsx` success path.
4. **#5 Unread dot on bell** — add `useUnreadCount` (filter `read=false`) and render a red dot on the Bell in `TopBar` of home.
5. **#2 Swipe-to-hype** — add horizontal drag handler on `SealedTile`; right-swipe past threshold fires 🔒 reaction with haptic + visual flash.
6. **#3 Camera-first posting** — split the photo CTA into "Shoot now" (`capture="environment"`) and "Pick from gallery" (no capture attr) on `create.tsx`.

## Phase 2 — Profile picture + Streak freeze + Configurable cadence (~1 turn)

7. **#11 Profile picture** — migration: add `avatar_url text` to `profiles`; storage bucket `avatars` (public); upload UI in `profile.tsx`; `Avatar` component renders image when present, falls back to letter.
8. **#10 Streak freeze** — migration: add `streak_freeze_used_at timestamptz` to `profiles`; tap streak chip → modal → consume token (1/week). Backend RPC `use_streak_freeze()` security definer enforces weekly limit + bumps streak.
9. **Configurable cadence** — migration: add `post_cadence text` ('daily'|'every_other'|'weekly') and `daily_cutoff_hour int` (default 22) to `profiles`; settings UI on profile page. Streak/missed-day logic uses these.

## Phase 3 — Heavy items (need your buy-in before I start)

These are real infra and I want to confirm scope before building.

10. **#1 Daily post reminder (push)** — Web Push requires:
    - generating VAPID keys (one-time, I'll store as secrets)
    - `push_subscriptions` table + register endpoint
    - service worker (`/sw.js`) just for push (no caching — see PWA guidance, caching SW breaks Lovable preview)
    - `/api/public/hooks/send-reminders` server route called hourly by `pg_cron` that finds users whose `daily_cutoff_hour` is approaching and who haven't posted today
    - **Caveat**: iOS only delivers web push to *installed* PWAs (Add to Home Screen), and only iOS 16.4+. I'll show users an "Enable reminders" CTA that explains this.

11. **#8 Buddy ping on missed day** — Once #1 + cron exist, easy add: same cron job checks for users past cutoff with no post today and inserts a notification (+ push) for `buddy_id`. No new infra beyond #1.

12. **#7 Reveal screen** — New route `/reveal/$goalId` rendered as a full-screen vertical-swipe reel (like Stories): one slide per sealed post on that goal, big image/text, caption, reaction bar overlaid, tap to advance, swipe down to dismiss. Linked from the feed tile when revealed, plus a notification when a goal first unlocks.

## Suggested execution

- **Reply "go"** → I ship Phase 1 right now (6 small wins in one batch).
- **"go phase 1+2"** → I do 1 first, then 2 next turn.
- **"go all"** → I do 1 now, then 2, then 3 across the next turns (Phase 3 will need the VAPID keys secret).
- **"just X, Y, Z"** → tell me which numbers and I'll do exactly those.

What's the call?
