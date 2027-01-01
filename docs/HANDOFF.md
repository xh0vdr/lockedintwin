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

**Fixed in Batches 3–8:** admins no longer read private messages; reaction/comment inserts require an authorized target.

**Known limitations, by planned batch**
- 3: addressed by the lifecycle, shared states and labelled forms.
- 4: addressed by the shared media player; no invisible overlays.
- 6: addressed by actual sealing dates and persistent labels.
- 7: daily and chat controls enlarged and labelled; real-device accessibility check still needed.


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

## Batches 3–8: commitment experience, reveal, Circle, profile and administration

Continued 1 Jan 2027. No publish and no deletion of existing user content. The owner waived intermediate batch approvals. Data changes from the previous implementation session (`0003_audience_reflections_circle_admin.sql`, `0004_private_drafts_and_activity.sql`) are now connected to screens. Migration `0005_add_collage_reveal.sql` adds Collage; confirmed applied in the Cloud database.

### Batch 3: Vault and commitment creation

- A commitment's lifecycle is calculated from its start and deadline, with `useServerClock` and `domain/commitment.ts`. Active counts exclude scheduled and revealed locks. The Vault leads with personal commitments, a latest reveal and Circle activity (with Daily retained).
- `create.tsx`: choose a commitment or start one; persistent labels, exact opening date/time, 5-minute/1-hour/day/week/month presets, optional start, category, description, why, success criterion, check-in rhythm, audience and partners; review before submission. Settings must not overwrite an audience the person already picked.
- `create_commitment` writes the goal and its viewers together. Audiences are Only me, current friends (a snapshot at creation), or selected friends. Partners get progress-only access unless explicitly in the audience. New friends do not receive old locks. Unfriending/blocking deletes the old grants; re-friending does not restore them.
- New `/lock/$id`: timeline of server-accepted receipts, scheduled opening, author preview, Add Seal, audience management, partners, reporting, encouragement. Reads are caller-scoped. Changing an audience row updates only `access,is_partner` (the column-level grant forbids upserting its key columns).
- Cloud tables: `goals` new details, `goal_viewers`, private `drafts`; queries `goal_post_counts`, `my_vault_summary`, `server_time`.
- Drafts preserve text and choices, never attachment bytes. Leaving warns about unsaved work. No false success while a write is pending.

### Batch 4: sealing, reveal and reflection

- Composer: up to 10 visual attachments at 50 MB each, photos/video/camera, preview/remove/reorder, voice recording + native preview and removal, text and caption in the same receipt. File checks use signatures, not filename alone; HEIC is explained as unsupported by many browsers. Stages are Preparing/Uploading/Finalizing; receipt id and server time appear only after acceptance. Same `client_request_id` makes a retry duplicate-safe. Attached media is not removed on a lost response.
- One `RevealPlayer` and `SealMedia` used by personal, group and fictional sample reveals. No invisible navigation over players. Reel: next/previous receipt, then next/previous attachment. Collage: chronological two-column wall, with every photo/video shown and text/voice-only tiles; tap opens the whole receipt. Native video and audio controls. Photos have full view. Author, acceptance time, caption and mixed text survive. Switching display does not change eligible receipts.
- Collage is now a creation format. Like Reel it shares every receipt; `is_seal_in_reveal` on the server treats both alike. Final Drop returns only the last receipt; Highlights returns only the marked ones. Owner sees everything with explicit shared/private labels; marking a highlight is an owner-checked RPC. The server also checks `goal_viewers.access='reveal'` and friendship, so progress-only partners and admins cannot open content.
- At a deadline the reveal updates without a reload. First opening has a short cover, then the player. Seen state is session-only UI state, not user data. Pinning available only after opening. Reveal comments retain owner delete, clear loading/retry and reports. Reflection panel now connected to personal and group reveals: self-reported Completed/Partly completed/Not completed, private or shared, optional writing, edit, follow-up commitment. Counts never stand for achievement.
- Cloud: `sealed_posts.client_request_id`, `is_highlight`, `media_paths`, `audio_path`; private `sealed-media`; `reflections` unique per person+commitment/challenge and permitted only after reveal.

### Batch 5: Circle and groups

- Circle retains Friends/Requests/Challenges. Friend search shows known relationships, incoming acceptance/decline, outgoing cancellation, “not accepted” states, and confirmed unfriend. Blocking, unblocking and reporting connected to `/u/$username`, private report UI, blocked list in Settings. Live request changes refresh Circle.
- Removed legacy `SealedTile`, `GoalChip` and content-fetching path (no remaining callers): removes swipe-to-react and three blind reactions. One Encourage action targets the latest accepted receipt and quietly alerts the author; there is no public score. Existing reaction rows remain.
- Groups: shared exact deadline with quick presets, invite selected friends, invitation title/description/date, pending members, join, multiple receipts per member, independent counts, organiser role. Neutral “No receipts submitted” instead of a failed-achievement label. Shared player after deadline; before it only one's own receipts. Group reveal re-fetches when its deadline passes.
- Members can leave; organiser may remove a member before reveal. Leaving organiser hands over to longest-standing member. A sole member cannot leave (server refuses). Only admins remove a whole challenge, with a reason. Confirmation dialogs state access consequences. Counts don't imply completion; shared reflections supply actual outcomes.
- Daily and messaging retained. Daily: up to two photos, friend-only, loading/error states, labelled comment form and larger controls, reporting. Fixed preview URL leaks. Native recording preview URLs revoked on change/unmount. Chat composer remains unobstructed, 44px controls, send errors visible.
- Alerts share `domain/alerts.ts` descriptions/destinations between in-app and push. The bell clears after seen; invitation links go to Circle/Challenges, seals to commitment detail, daily comments to Daily. No claim that a first group receipt completed a challenge. Muted topics enforced by server trigger.

### Batch 6: You, settings and onboarding

- Replaced score-oriented profile with personal commitments, server totals, pinned reveals and actual last seven sealing days (`my_vault_summary.activity`) in saved timezone. Streak kept separate. Freeze appears when there is a restorable lost streak; adds no fictitious receipts. Actual server totals are used, not sums of a truncated list.
- `/history`: searchable, paged commitments and separate reflection entries with titles/link back. `/settings`: display name, default audience, blocked list, alert topics, device timezone, password change, data export, account deletion, help, logout. The first visit records device timezone only if none saved.
- Password change confirms current password server-side, then uses Auth password change. Sensitive operations live in `account.functions.ts` / `account.server.ts` and are authenticated.
- Own data export pages through every query, applies RLS, includes own commitments/seals/reflections/dailies/comments, conversations and friendship/groups, with links to files only in caller's own folder, valid 24h. File is JSON; no passwords or keys. Download verified in the browser. Export can include conversation messages written by the other participant, just as visible in the conversation.
- Self-deletion asks for current password and permanent confirmation; admins must hand over first. Server removes files in each own prefix, domain records via `erase_account_data`, drafts/follows/roles/profile, deletion-log copies and Auth. Failure is reported, never swallowed. Tested only on a newly-created disposable account with one Daily photo; it was removed. No existing user's account was deleted. AWS must implement a resumable coordinated cleanup (storage and PostgreSQL cannot transact together here).
- Auth: persistent labels, show/hide password, password-manager autofill, username requirements, clear failure/loading; existing username login preserved. `/welcome` is optional interactive three-step sample, with fictional bicycle restoration photos and the shared reveal player. Not a deadline bypass: the sample is isolated fictional UI, never writes receipts. Real locks offer a five-minute deadline.

### Batch 7: accessibility and desktop

- Persistent labels now reach composite menu triggers (`FieldControlContext`); otherwise the previous Select root dropped their ids. Native text inputs, recorders, photo removal, comment and chat controls have accessible names. Native keyboard focus, dialog traps/Escape and reduced motion retained. Shared modal content above main navigation. Phone safe areas retained.
- Confirmed no horizontal scrolling on Vault/Drops/Circle/You/Settings/Archive at 360, 768, 1280; desktop sidebar retained. Native media players tested with a recorded voice note and video. Focus and reduced-motion checks described in verification below.
- Not a certification of WCAG conformance; real screen-reader and device checks remain a release check. No new palette or competing colours.

### Batch 8: administration, testing and AWS handoff

- `/admin` now Overview/Reports/People/Content/Record. Figures from `admin_overview`, never invented health/hosting statistics. Reports close as handled/dismissed with a reason; authorized removal also records a reason. Record shows last 200 admin actions/deletions, sealed/message fields redacted. No admin access to messages or sealed contents.
- People: username search, freeze gifts, weekly renewal, confirmed account removal. Removed unbounded user/score/streak editing UI. Password recovery issues a random temporary password with a recorded identity-verification reason, displays once, and tells the recipient to change it. It is not a verified production recovery channel. AWS needs verified recovery (no synthetic email links).
- `admin.functions.ts`: caller-role check before privileged Auth or storage actions; records Started then Done/Failed before/after password or deletion, never a password in the record. Existing table update triggers record freeze gifts. Deleting someone else's account keeps the admin deletion record; self-deletion purges private copies.
- No actual privileged destructive action exercised on a real user. These operations remain a release check with test-only accounts.

### AWS implementation order and nonportable pieces

1. Port database migrations 0003–0005 and their caller-scoped rules, triggers, immutability, friendship/audience revocation, group leave/handover, moderation actions, streak/timezone, idempotent receipt acceptance and reflection uniqueness.
2. Port data hooks behind `src/lib/api`; no Cloud calls belong in new screens. Map `*.functions.ts` to authenticated Amplify server operations. Keep these URLs and DTOs.
3. Private S3 for receipt/daily media, object metadata/signature/size validation, per-user paths, time-limited signing only after reading an authorized receipt. Account deletion/export must coordinate private S3 and PostgreSQL. Public avatars are an explicit separate policy.
4. Replace synthetic-email username Auth and temporary-password admin workflow with managed username identity and verified recovery. Recheck caller on every privileged operation.
5. Port push subscription ownership, one-time queue tickets, notification topics and EventBridge reminders. Realtime topics must be restricted to the caller; don't broadcast content before reveal. Native phone notifications still require a real-device delivery check.
6. Adopt the pure domain tests and the manual script in `TESTING.md`. Do not infer success from receipt counts.

### Remaining external release checks (do not publish automatically)

- Immediately after the next approved publish, make `daily-posts` private. The old published version still uses public links; flipping now would break it. Signed URLs in the new version are tested.
- Real iOS/Android home-screen safe areas, audio/camera permissions and web push delivery/reminders on the published app.
- Screen-reader acceptance and real device download behavior, especially Safari.
- Authenticated admin resolve/remove/password/user cleanup on test-only data, and self-deletion cleanup failure recovery. Server-role checks reviewed; browser admin UI will be tested with controlled fixtures, not other people's data.
- AWS resources, budgets, monitoring, verified recovery and production integration are not provisioned here.

### Verification in this continuation

- 34 automated rule tests passed. Latest typecheck build OK. Independent review: 0 critical, 0 high. Collage constraint confirmed applied in Cloud.
- Real browser flows with test-only accounts: creation, all styles, photos/video/voice/text, shared/owner reveals, reflections/pinning/comments, friends, audiences/partners, reporting/blocking, groups, dailies, messages, draft restore/leave warning, profile/password/export. See TESTING.md for precise coverage.
- Admin screen/report interaction verified with controlled test responses; ordinary user guard verified live. Real privileged operations remain a release check.
- Self-deletion tested on a new disposable account, not existing user data. Files and sign-in removal confirmed by the successful server response; no broad deletion queries run.
- Test-only material is labelled Sample. `testvault27` and `testcircle27` are friends and group members; sample locks have real deadlines (four revealed, four open for new uploads). Passwords not in the project; supplied privately in Files.

**Final clarification:** Self-deletion was exercised on a new disposable account (one Daily photo) and returned to sign-in. The two main test passwords were verified by logging in from an empty browser context; earlier password-change testing had left the author's password changed, and the private file now contains the verified value. Group leave/handover and organiser removal were both exercised with separate fictional sample groups. The four open personal locks last 30 days; the four completed locks opened naturally at their deadlines. No early-reveal rule was bypassed.

**Additional regression checks passed:** a scheduled commitment has no Add Seal; an expired one refuses another receipt; muted group alerts survive reload; signing into the other account on the same page shows its own data. A receipt was really accepted, its response intentionally lost, and then retried: it produced one receipt, not two. These checks used test-only material.
