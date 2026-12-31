# LockedIn 2.0: audit and roadmap

Approving this plan starts **Batch 1 only**. I stop after each batch for you to test and approve.

## 1. Assessment

The core works: commitments, mixed-media seals, reveals, friends, group challenges, outage handling. Late seals are refused by the server, and other people cannot read a seal before its deadline. No rewrite is needed. The weak points are inconsistent rules between screens, promises the app does not keep, and hand-built styling on almost every screen.

Checked by reading the code and querying the live database. I did not click through signed-in screens or measure speed. Your Amplify version is not in this project, so I could not compare against it.

## 2. Confirmed problems

**Trust and privacy**
1. **Reveal formats are not enforced.** The server sends every seal and the Reveal screen hides some. The Vault can also show seals that Final Drop should keep hidden.
2. **Highlights cannot be chosen.** The app promises a choice but shows the last three. 3 of the 5 commitments on record use it.
3. **Commitments are not locked.** With technical skill, an owner can move a deadline (opening it early), change the format, backdate a seal, or swap a sealed file.
4. **Streak and freeze values can be edited** the same way.
5. **Logging out does not clear loaded data**, so the next person on that device could briefly see it.
6. **Daily photos open for anyone with the link**, even logged out.
7. **Admin** can read sealed content, set passwords and edit scores. Any account that takes the name "admin" becomes one.

**Broken or misleading**
8. **Push alerts and reminders are not being sent.** Every hourly reminder is rejected, and the push key is missing.
9. **Streak freeze does not restore a streak.** It only uses up the freeze.
10. **The Vault counts expired commitments as live.** Only 1 of the 5 on record is active.
11. **The weekly calendar is drawn from streak length**, not real days. Days follow UTC, not the user's timezone.
12. **"Goal missed" and "didn't finish" are based on number of seals**, not the outcome.
13. **Vault, Profile and Drops can say "nothing here" while loading.**
14. **Reveal tap zones cover video controls.** Revealed videos and voice notes also display wrongly in the Vault.
15. **Voice preview** probably fails right after recording. This comes from the code; I will confirm it in Batch 4.
16. Group reveals never appear in Drops, and Back from a reveal always goes to the Vault.

**Design and accessibility**
17. Faint text has 2.6:1 contrast and copper button text 3.4:1. The target is 4.5:1.
18. Over 100 pieces of text are 9 to 11px, and pinch-zoom is blocked.
19. Reduced motion is ignored, many buttons are too small, and desktop is a narrow phone column.

## 3. Direction

**A private vault, told like an editorial story.** Near-black and copper stay. Serif is for commitments, reveals and reflections; Inter for everything you operate; mono only for time and receipts. Fewer boxes, more lists and timelines. Copper means action, green confirmed, amber deadline near, red failure.

Words stay fixed: Lock, Seal, Receipt, Drop, Reveal, Reflection.

## 4. Roadmap

| Order | Batch | Impact | Credits (est.) | Needs |
|---|---|---|---|---|
| 1 | Visual foundations | High | 14–18 | – |
| 2 | S: Trust fixes (added) | Critical | 8–12 | – |
| 3 | 2: Navigation and Circle | High | 12–16 | 1 |
| 4 | 3: Vault and creating a commitment | Very high | 22–28 | 1, S, 2 |
| 5 | 4: Sealing, reveal, reflection | Very high | 26–34 | S, 3 |
| 6 | 5: Circle and groups | Medium | 18–24 | 2, 3 |
| 7 | 6: Profile, settings, onboarding | High | 18–24 | 3, 4 |
| 8 | 7: Accessibility and desktop pass | Medium | 8–12 | 1–6 |
| 9 | 8: Admin, testing, AWS handoff | Medium | 12–18 | all |
| | **Total** | | **138–186** | |

These are estimates, not quotes. Your last 59 finished requests used 128 credits, about 2 each and 7.3 at most; each batch equals several of those. The workspace holds 259 credits, so a 200 limit leaves a small margin. I will report actual use after each batch. If we run over, I would cut in this order: admin polish, desktop extras, archive search, accountability partners.

**Batch S.** Enforce formats on the server, lock deadline and format once started, protect seal times, files and streak values, clear data on logout, make daily photos private, close the "admin" name loophole, fix the freeze, and repair alerts. I recommend it straight after Batch 1 because these affect the live app.

**Batch 2.** Vault, Drops, Seal, Circle, You. Circle holds Friends, Requests and Challenges, with Messages inside. Old links keep working. Back returns to the real previous screen. Desktop gets a sidebar.

**Batch 3.** One shared rule for active or revealed. Vault leads with your commitments and a direct Add Seal. Creation gets presets, exact date and time, timezone, audience, review step and drafts.

**Batch 4.** Composer with reorder, file sizes, drafts, real upload states, retry, duplicate protection and a receipt. One reveal player for personal and group. Highlights chosen while sealing. Reflection with completed, partial or not completed, plus a follow-up commitment.

**Batch 5.** Clear request states, block and report, accountability partners who see progress but not content, leave a group, and neutral wording.

**Batch 6.** Real activity calendar, commitment history, settings, data export, account deletion, clearer sign-up, and a short sample commitment.

**Batch 7.** Each batch already includes phone and accessibility checks; this is the full keyboard, screen-reader, zoom and desktop pass.

**Batch 8.** Structured admin with reports and an action log, measured speed, full regression, demo data, usability test script and final handoff.

## 5. Preserve, improve, remove, add

- **Preserve:** all user data, outage screens, mixed-media seals, group sealing, friends-only access, pinning, comments.
- **Improve:** everything in section 2.
- **Remove from view:** Vault Score (it only counts seals), the lock/fire/eyes reactions on locked seals (one encouragement instead), swipe-to-react, repeated sealed tiles. Data is kept.
- **Add:** commitment timeline, reflection, accountability partners, receipts.
- **Defer:** time capsules, templates, insights, new messaging features, advanced reminders.

## 6. Main regression risks

- **Audience choice (Batch 3)** touches who can see goals, seals, files, comments and alerts. This is the biggest risk. I will test it as owner, friend, stranger and group member.
- **Format enforcement (S)** changes old reveals. Until highlights are picked, friends see "no highlights chosen"; the owner can pick them.
- **Locking deadlines (S)** means mistakes cannot be corrected after starting, so Batch 3 adds a review step.
- **Private daily photos (S)** change how existing photos load.
- **Navigation (2)** could break links in old notifications. Redirects cover this.

Database changes only add things. Each batch is a separate version you can return to; that does not undo database additions.

## 7. Decisions I need later

None affect Batch 1. I will use the recommendation unless you say otherwise.

| Before | Question | Recommendation |
|---|---|---|
| S | Should admin still read sealed content? | No, only reported content |
| 3 | Default audience? | Only me; existing commitments stay with friends |
| 3 | Do new friends see older commitments? | Not unless you share them |
| 4 | Can you preview your own seals? You once turned this off; the spec allows it | Allow it from the commitment page |
| 5 | Keep Messages and Daily? | Yes, both smaller |
| 6 | Password recovery? 8 of 10 accounts have no real email | Build it in Amplify; until then admin reset stays, confirmed and logged |

Sharing your Amplify database schema before Batch 3 would avoid mismatched names.

## 8. Batch 1 scope and acceptance criteria

Scope: colours, type, spacing, motion rules and shared components (buttons, fields, tabs, cards, status labels, empty and loading states, dialogs, bottom sheets, toasts). Screens inherit these now; layouts change in their own batches, so nothing is styled twice.

- Text contrast is at least 4.5:1; field borders and icons at least 3:1.
- No text below 12px; form text is 16px.
- Shared buttons and navigation targets are at least 44px.
- Keyboard focus is always visible, and pinch-zoom works.
- Reduced-motion settings are respected.
- Every shared component has its relevant default, focus, pressed, disabled, loading and error states.
- No sideways scrolling at 360, 393, 768 and 1280px.
- Login, sealing, reveal, friends and group screens still work as before.
- No database, access or navigation changes, and nothing is published.

## Technical details

- **Seams for AWS:** data access already sits in `src/lib/api/*`. `AuthScreen`, `notifications.tsx` and `u.$username.tsx` call the backend directly and move there when touched. No repository-wide abstraction layer.
- **Shared lifecycle:** `src/lib/domain/commitment.ts`, pure functions with tests, using server time.
- **Batch S:** format-aware function used by `sealed_posts` read rules, `fetchPostContent` and `fetchRevealedGoal`; `sealed_posts.is_highlight`; column-level update grants on `goals`, `team_challenges`, `profiles`, `messages`; server-set `created_at`; no update on `sealed-media`; private `daily-posts` with signed links; `queryClient.clear()` on account change; drop `auto_grant_admin`; `x-cron-secret` in scheduled jobs and Vault.
- **Batch 3:** `goals.audience`, `starts_at`, `description`, `success_criterion`, `checkin_frequency`; new `goal_viewers`. `visible_seals()`, comments, reactions and `notify_friends()` must respect audience.
- **Batch 4:** `sealed_posts.client_request_id` (unique per user), `goal_reflections`, bucket size and type limits, server-side file signature checks, orphan cleanup.
- **Batches 5, 6, 8:** `blocks`, `reports`, `goal_partners`, `profiles.timezone`, `admin_actions`.
- **Not portable as is:** username login through made-up emails, live subscriptions, storage signing and `pg_cron`/`pg_net` push. Each needs an Amplify equivalent. Migration history spans `supabase/migrations` and `drizzle/migrations`; both stay.
- **AWS must re-implement and test:** format, deadline and audience enforcement, admin roles, recovery, rate limits, private S3 access and file validation.
- **Documents:** Batch 1 adds the spec as `docs/LOCKEDIN_2_SPEC.md` and starts `docs/HANDOFF.md`, updated every batch.
