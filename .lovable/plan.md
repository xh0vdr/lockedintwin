## Goal
Make the home-screen-installed website behave like a real app: send a system notification (and an in-app one) for every relevant social event, plus daily/streak reminders.

## Events covered
- Friend seals a new goal (first seal on a goal) → "X sealed something new"
- Friend adds another seal to an already-sealed goal → "X added to their seal"
- Friend posts a daily → "X posted a daily"
- Someone comments on your daily → "X commented on your daily"
- Someone reacts to your daily — note: there is no reaction system on daily posts today, only on sealed posts. I'll add 🔥/❤️ reactions on daily posts and notify the owner.
- Friend request received → "X wants to be friends"
- Friend request accepted → "X accepted your request"
- Daily reminder (already exists, will also push)
- Streak about to end (within X hours of breaking) → "Your streak is about to end"

## Architecture

```text
event happens
   │
   ▼
DB trigger on source table  ──►  INSERT into public.notifications
                                          │
                                          ▼  AFTER INSERT trigger
                                  pg_net POST /api/public/hooks/send-push
                                          │
                                          ▼
                              TanStack server route:
                              - load notification row
                              - load push_subscriptions for that user
                              - send Web Push (VAPID) to each endpoint
                              - prune dead 404/410 subscriptions
```

The client already shows in-app notifications live via Supabase Realtime; this just adds the OS-level push.

## What gets built

### Database (one migration)
1. Triggers + helper functions to auto-insert `notifications` rows for:
   - `sealed_posts` insert (notify each friend; type `friend_sealed` for first post on a goal, `friend_added_to_seal` for subsequent)
   - `daily_posts` insert (notify each friend; type `friend_daily`)
   - `daily_comments` insert (notify daily-post owner if not self; type `daily_comment`)
   - `friend_requests` insert (notify receiver; type `friend_request`)
   - `friend_requests` update to `accepted` (notify sender; type `friend_accepted`)
   - New `daily_reactions` table (🔥/❤️) + trigger (type `daily_reaction`)
2. Hourly cron entry that calls `/api/public/hooks/streak-warning` for users at risk of losing their streak.
3. `AFTER INSERT` trigger on `public.notifications` → `pg_net` POST to `/api/public/hooks/send-push` with `{ notification_id }`.

### Server routes / functions
- `src/routes/api/public/hooks/send-push.ts` — receives a notification id, sends Web Push to all that user's `push_subscriptions`, deletes dead ones. Uses `web-push` with VAPID env vars.
- `src/routes/api/public/hooks/streak-warning.ts` — finds users whose streak will break in the next 3 h and inserts streak-warning notifications.
- `src/lib/push.functions.ts` — auth-protected server fns: `savePushSubscription`, `removePushSubscription`, `getVapidPublicKey`.

### Client
- `public/sw.js` — service worker that handles `push` events, shows the notification with title/body/url, and `notificationclick` opens the right route (e.g. `/u/<username>`, `/notifications`, `/messages/<id>`).
- `src/lib/push.ts` — register SW, ask for permission, subscribe via `PushManager`, persist via server fn. Safe no-op on browsers that don't support Web Push.
- `src/components/EnableNotificationsCard.tsx` — small card on Profile + a one-time banner on Vault prompting to enable notifications when permission is `default`.
- New `useDailyReactions` hook + reaction bar on each daily post (🔥/❤️).
- Notifications page handles the new notification `type`s (icons + click-through URLs).

### Secrets (need to add)
- `VAPID_PUBLIC_KEY` (publishable — also exposed as `VITE_VAPID_PUBLIC_KEY` for the client)
- `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` (e.g. `mailto:you@example.com`)

I'll generate the keypair for you in the sandbox and pass the values to `add_secret` so you only need to approve.

## Limitations to be aware of (PWA reality)
- **iOS Safari**: Web Push only works when the site is installed to the Home Screen (iOS 16.4+) AND requires user interaction to request permission. The "Enable notifications" button handles this.
- **Notifications won't fire when device is fully offline** — push is delivered when the device comes back online.
- Browsers that block service workers (incognito, some Android browsers) silently skip push; in-app notifications still work.

## Out of scope (kept lean per your earlier note)
- No email/SMS fallback.
- No per-notification mute settings; one master toggle per device.
- No badging API on the app icon (cross-browser support is poor; can add later).

Reply "go" to build, or tell me anything to change/cut.
