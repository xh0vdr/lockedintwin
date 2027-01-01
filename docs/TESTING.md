# LockedIn 2.0 acceptance and demo script

Run this against the preview. Do not publish as part of testing. Never change another person's account or receipt to make a test pass. Use dedicated sample accounts, sample-labelled content, and future deadlines that really pass.

## Automated rule tests

Run `bun test tests`. Covers connection failures, navigation, reveal eligibility (Reel/Collage/Final Drop/Highlights), collage arrangement, lifecycle, calendar/timezone, check-in rhythms, file signatures/size, freezes and alert wording/destinations. No markup or snapshot tests. Latest run: 34 passed, 0 failed.

## Accounts for the owner

- `testvault27`: author. Four already-revealed sample locks (one per style), four open 30-day locks for uploading your own photos/voice/video, one pinned reveal with a shared reflection, Daily with two pictures and a friend's comment, sample group chapters.
- `testcircle27`: accepted friend and group member, so the owner can test the other side in a separate browser.
- Passwords are delivered privately in Files, never in project files. These are disposable test identities, not admins. They share no production users' data. No existing user's password changed.
- Earlier `testlock` and `testfriend` accounts were created before the sandbox restarted; their passwords were not retained. Do not use or reset those accounts unannounced.
- `/welcome` is a fictional sample (bicycle restoration); it never writes data or bypasses a real deadline.

## A short demo (owner)

1. Log into the preview as `testvault27` and open Drops → Newly revealed. Open the Reel sample: two receipts, photos in the first, video/text/voice in the second. Previous/Next changes receipts; attachment controls change photos. Click native media controls.
2. Open the Collage sample: a wall of photos/video. Open a tile, read its text and caption, next attachment, full view, close. Switch Reel/Collage without changing who may see it.
3. Open Final Drop and Highlights in the other browser as `testcircle27`: only the last receipt in Final Drop, only the marked one in Highlights. As the author, you see all with shared/private labels.
4. Upload real photos to an open “add your own” sample lock, or create a lock using the five-minute preset, current-friends audience and style of your choice. Seal text + two photos + voice/video. Check the receipt id/time. Preview as author; friend sees only that it was sealed. Wait until the real deadline. No timestamp edits, no early-open bypass.
5. After opening, say how it went, share reflection, add a comment in the friend browser, pin. Revisit You → archive.
6. Circle → Challenges: both accounts are members of the open group. Add several receipts each. One sees only one's own content before the deadline. Once it opens, both see all members' content.
7. In Vault → Daily, post two photos, then comment/react as the friend. Circle → Messages: send and receive.
8. Settings: display name, defaults, alert switches, timezone, change password (save the new one privately!), export data. Leave destructive cleanup to a new disposable account, never your own.

## Browser flows exercised in this request

Real Lovable Cloud, owner and friend:

- Sign-up and username/password login of the two test accounts; later password change and verification of the saved password.
- Friend request, accept, search-existing-friend; sample lock creation, all formats, review, immutable commitment navigation, two receipts per lock.
- Multi-photo, video, text+media, two-second microphone recording and preview; native video and voice playback in the accepted receipt. Receipt confirmation.
- Draft save/restore, leave warning and staying.
- Owner private preview; friend reveal authorization, Final Drop/Highlights filtering, Collage tile/full receipt, Reel/Collage switch, attachment controls.
- Reflection creation, shared reflection visible to friend, pin, friend reveal comment.
- Progress-only audience denied content, update to reveal access allowed, partner flag, report, block, unblock, re-friend (did not restore prior access), manually reshare all sample locks.
- Group create, invite acceptance, two receipts per member, independent counts, member before deadline only reads own, post-deadline sees both. Leave/handover and organiser removal tested with separate sample challenges.
- Two-photo Daily, friend photo loading, comment, reaction, message send/receive, avatar/display-name, settings, JSON export downloaded and contents checked.
- Alerts bell cleared after visit; shared alert descriptions/link tests. Alert switches saved and stayed changed after reload.
- Scheduled lock has no Add Seal; expired lock refuses another receipt. Same-browser account switch showed the second person’s data, not the author’s cached data.
- Lost acceptance response simulated after the real server accepted a receipt; retry succeeded, and timeline grew by exactly one. No duplicate receipt.
- Account self-deletion on a newly-created disposable account with one uploaded Daily; sign-in removed. No real account removed.
- Vault/Drops/Circle/You/Settings/Archive at 360, 768, 1280px: no sideways scroll. Focus ring on a labelled select, keyboard Escape modal, reduced-motion setting. Loaded media screenshots viewed.

Controlled browser responses, not real admin writes:

- Admin Overview figures render; report UI sends dismissal and reason, becomes empty afterward; People, Content, Record sections render. Ordinary signed-in test account is refused Admin by the real role check.
- No actual privileged password reset, account removal or report decision made against a real person. Release check remains: real admin credentials with test-only targets.

## Failure/regression checks before release

- Owner/friend/progress-only partner/stranger/admin must never gain content outside a permitted reveal; test direct server function and storage requests too.
- A late/scheduled seal is refused by the database; malformed ids return a safe unavailable screen.
- A retry after a lost acceptance response creates one receipt only. Uploaded/attached files must never be deleted by the retry's cleanup.
- New friends do not see old locks until shared. Unfriending/blocking/revoking access must end future signed URL issuance. Previously downloaded copies cannot be revoked.
- Group leaver's content disappears to other members. Last organiser cannot silently delete the challenge.
- Reflections cannot be written before a deadline; private reflections cannot be seen by another person/admin.
- Admins see metadata and redacted deletion logs, not private messages/receipts. Modifying protected receipt fields, deadline/format/time and score as an ordinary user must fail.
- Outage → understandable retry, no false “empty” or “bad password”; second sign-in must never flash the first person's cached data.
- Sensitive deletion/password actions verify current password and caller; cleanup is complete, resumable and logged when storage fails. Run on disposable accounts.
- Actual iOS/Android camera/microphone, home-screen safe area, push notifications and hourly reminders. Not yet exercised on real devices.
- Real screen-reader / 200% zoom / Safari downloads. A keyboard and layout pass is not WCAG certification.

## Usability test (ask another person)

Give no instructions beyond the task. Note whether they can: start a five-minute lock, choose who opens it, explain what's fixed, seal a photo and a voice note, find their receipt, open a reveal, change Reel/Collage view, mark the outcome, find settings and block someone. Ask them who may see the content and when. Measure time and misunderstandings rather than inventing success scores.
