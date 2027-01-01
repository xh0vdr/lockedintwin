# LockedIn 2.0 handoff

For integrating this project's changes into the Amplify version. Updated after every batch.
Specification: [LOCKEDIN_2_SPEC.md](LOCKEDIN_2_SPEC.md). Nothing here claims verified AWS behaviour.

## Batch 1: visual foundations

Presentation only. No route, database, storage, authentication, API or authorization change, so no AWS work is required.

**Take these first**
- `src/styles.css`: all tokens. `src/routes/__root.tsx`: font links, viewport (zoom allowed), `<Toaster />`.
- `src/components/ui/*`: restyled button (new `loading`), input, textarea, select, switch, radio group, slider, progress, tabs, card, badge, dialog, alert dialog, sheet, drawer, toast, skeleton.
- New: `ui/field.tsx` (label, hint, error wired to one control), `ui/state.tsx` (`EmptyState`, `LoadingState`).

**Then the screens.** Every file in `src/routes` and `src/components` had class names replaced; logic is unchanged except:
- `DailyFeed`: a failed post shows a toast instead of a browser alert.
- `CountdownTimer`: deadlines within 6 hours are amber; red is no longer used for time.
- `reveal.$goalId`: an owner's early preview says "sealed", not "revealed".
- `SealedTile`: reaction buttons have accessible names and a pressed state.

**Removed tokens:** `--gold` (use `--warning`), `--info`, `--danger`, `--border-active`, `--text-secondary` and `--text-tertiary` (use `--muted-foreground`, `--subtle-foreground`). Removed utilities: `.text-display*`, `.text-body*`, `.text-mono-data`, `.text-label`, `.pb-nav`.

**Test results**
- Contrast, worst surface: body text 14.3:1, secondary 7.7:1, faint 5.6:1, copper text 5.1:1, copper button text 6.1:1, field borders 3.3:1.
- In a browser as a temporary test account: 9 screens at 360, 393, 768 and 1280px without sideways scrolling, text under 12px or fields under 16px.
- Create a lock, seal text, owner preview, create a group challenge, seal to it, friend search: passed.
- Not exercised: a second person's view of a reveal, video and voice recording, sending messages, admin panels, real iOS and Android devices.

## Batch S: trust fixes

Database changes are in `drizzle/migrations/0002_trust_fixes.sql`. Every rule below must exist on the AWS server; the screens only explain it.

**Rules AWS must enforce**
- Reveal: the owner reads all own seals at any time. After the deadline, accepted friends read what the format shares: `reel` all, `final` the last by (`created_at`, `id`), `highlights` rows with `is_highlight`. Group seals: members only, never pending or declined invitees.
- Admins never read seal content. They list seals as metadata and delete by id. The deletion log hides content fields for seals.
- Goals and group challenges: after creation only `pinned`, `status` and `buddy_id` change, for admins too. The deadline must be in the future. Only admins delete a group challenge.
- Seals: `created_at` comes from the server; a seal belongs to one goal or one challenge; each file must be the author's own, already uploaded, and cannot be replaced or removed once attached.
- Score, streak, freeze and last-seal values change only on the server or by an admin.
- Freeze: restores `lost_streak` if lost within 7 days, uses a bonus freeze first, else one per 7 days, and moves `last_seal_date` to yesterday at the earliest. It adds no seals.
- Messages: the receiver may change `read_at` only.
- The name "admin" grants nothing. Roles are given in `user_roles`.
- Daily photos: signed links (1 hour) for the owner, friends and admins.

**New data:** `sealed_posts.is_highlight`, `profiles.lost_streak`, `profiles.streak_lost_at`, table `push_queue` (server only). Functions: `is_seal_in_reveal`, `set_seal_highlight`, `admin_delete_seal`, `admin_deletion_log`.

**Alerts:** the database stores an alert, adds a one-time ticket to `push_queue` and calls `/api/public/hooks/send-push`, which deletes the ticket before sending. `src/lib/web-push.server.ts` replaces the `web-push` package, which cannot run on the published server. Hourly reminders use Lovable's managed scheduler; AWS needs its own (EventBridge or similar). `CRON_SECRET` is no longer used.

**Client:** `src/lib/domain/reveal.ts` and `streak.ts` mirror the server rules and have tests. `useAuth` clears loaded data when the account changes and removes the device's alerts on logout.

**Test results**
- Dry run in the database as owner, friend, stranger and admin: every rule above passed.
- In a browser with temporary accounts: choosing highlights, freeze, sealing with a photo, friend and stranger reveal, admin list, removal and log, group member and declined invitee, daily photo link, two accounts on one open page.
- Alert sending ran in a copy of the published server's runtime; Google's service accepted the keys (it answered "device expired" for a made-up device).
- Not exercised: an alert arriving on a real phone, reminders on the published site.

**To do when publishing:** make the `daily-posts` bucket private straight after the new version is live. The older version shows these photos through public links and would lose them.

**Found, not changed:** admins can read private messages; reactions and comments can be added by anyone who knows a post's id (Batch 5).

**Known limitations, by planned batch**
- 3: expired commitments counted as live; empty messages can appear while loading; hand-built form fields not yet using `Field`.
- 4: reveal tap zones cover media controls.
- 6: weekly calendar drawn from streak length; login fields lack visible labels.
- 7: small inline links and comment controls in the Daily feed are below 44px.


## Batch 2: navigation and Circle

Presentation and routing changes only. No database migration, authentication, authorization, storage, or API changes. No user data changed and nothing published.

- Five main destinations: Vault, Drops, Seal, Circle, You. Circle contains Friends, Requests and Challenges, with Messages in its header.
- `/friends` redirects permanently to `/circle?tab=friends`; `/group` to `/circle?tab=challenges`. Existing `/group/$id` and `/messages/$friendId` links remain valid, including notification links.
- Circle section and username query live in the URL and survive reload/back. Search edits replace history instead of adding a history entry for each character.
- `BackButton` uses router history with a direct-link fallback. Used on profiles, group detail, messages and reveals.
- Nested group, message and other-user profile screens highlight Circle; personal reveals highlight Drops. The desktop sidebar begins at 1024px; smaller screens retain the five-item bottom navigation. Chat retains an unobstructed composer.
- `TopBar` exposes Alerts throughout the app. Friends and challenge presentation reuse the existing API hooks and permissions. Loading/error states do not masquerade as an empty circle.
- AWS integration: copy the route redirects, Circle components, navigation and shared back button. Preserve these route URLs and existing API contracts; no new data fields, storage behavior or access grants are needed.

**Verification:** browser as the preview user: five links, section switching/reload, old links, username search/profile/back (search retained), messages/back, challenge form/cancel, no sideways scrolling at 360/394/768/1280px. Viewed phone and desktop screenshots. Existing domain tests and new navigation mapping tests passed. No friend request, message or challenge was sent in this check. Real phones and group/reveal playback remain untested in this batch.

## Draft-saving type correction

The draft-saving hook accepts a JSON-compatible object instead of arbitrary unknown values, matching the generated `drafts.body` contract. Draft deletion still uses `null`. No new data, access, or storage requirements; no runtime behavior changes.
