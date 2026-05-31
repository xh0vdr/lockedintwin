## Part 1 — Voice note preview before sealing

In `src/routes/create.tsx`, after a voice note is recorded:

- Show an inline `<audio controls src={URL.createObjectURL(blob)} />` player so the user can listen.
- Add a "Re-record" / "Remove" button to discard and re-capture.
- Revoke the object URL on unmount / replace to avoid leaks.

No DB or server changes; this is purely UI on the existing `VoiceRecorder` flow.

## Part 2 — Team Challenges

### Concept

A Team Challenge is a shared goal with a single deadline. Members are invited (like friend requests), accept to join, then each member contributes their own seal(s) (text / photo / voice — reusing the existing sealed_posts pipeline). The challenge lives in a new **Group** tab. When the deadline hits, it auto-unlocks to only the people who are added by them showing each member's status (✅ has a seal / ❌ none).

### Database (one migration)

```text
team_challenges
  id, owner_id, title, description, category, deadline, created_at

team_members            -- accepted membership
  challenge_id, user_id, joined_at  (PK challenge_id+user_id)

team_invites            -- pending invites
  id, challenge_id, sender_id, receiver_id, status (pending|accepted|declined),
  created_at, responded_at

-- Reuse sealed_posts for content; add nullable column:
ALTER TABLE sealed_posts ADD COLUMN challenge_id uuid;
```

RLS:

- `team_challenges`: SELECT to members + owner + invitees; INSERT by owner=auth.uid(); UPDATE/DELETE by owner or admin.
- `team_members`: SELECT to any member of that challenge; INSERT only via accepting an invite (server fn with service role).
- `team_invites`: SELECT to sender/receiver; INSERT by sender if owner or member; UPDATE (accept/decline) by receiver.
- `sealed_posts` insert policy extended: allow when `challenge_id` is set AND user is a member AND challenge.deadline > now().

Helper SQL function `is_team_member(_cid uuid, _uid uuid)` security-definer for policies.

### Triggers / notifications (reuse `notifications` table + push pipeline)

- `on_team_invite_insert` → notify receiver, type `team_invite`.
- `on_team_invite_update` (accepted) → notify all existing members, type `team_member_joined`.
- `on_sealed_post_insert` extended: if `challenge_id` is set, notify all OTHER team members with type `team_seal_added` ("teammate added a seal"). If it's the first seal by that user → also `team_member_completed` ("X just completed theirs").
- Hourly cron (extend existing `streak-warning` route or add a sibling `team-deadline-warning`) → for challenges with deadline within 6h, notify members who have 0 seals → type `team_falling_behind`.
- Public reveal: handled at read-time (no trigger needed) — when `deadline <= now()` the challenge page shows each member's ✅/❌ status to anyone authenticated.

### Server functions (`src/lib/teams.functions.ts`)

- `createChallenge({ title, description, category, deadlineDays, inviteeIds })` — inserts challenge, makes owner a member, creates invites.
- `respondToInvite({ inviteId, accept })` — updates invite, on accept inserts into `team_members`.
- `listMyChallenges()` — returns active + past challenges I'm a member of, with member count and my seal count.
- `getChallenge({ id })` — challenge + members (with profiles) + my-seal list + (after deadline) every member's status.
- `inviteMore({ challengeId, userIds })` — member-only.

### Client

- New route `src/routes/group.tsx` — Group tab listing my challenges, pending invites at top with Accept/Decline, button "New Team Challenge".
- New route `src/routes/group.$id.tsx` — challenge detail: title, countdown, member grid with avatars + per-member seal count (pre-reveal) or ✅/❌ (post-reveal), "Add a seal" CTA → reuses the existing create form but pre-tags `challenge_id`.
- Add **Group** entry to `BottomNav.tsx` (5 tabs).
- Extend `create.tsx`: if navigated with `?challenge=<id>`, pre-select team mode and attach `challenge_id` on insert.
- Notifications page: add icons + click-through URLs for the 4 new notification types.

### Out of scope

- Live group chat (use existing DMs).
- Per-member leaderboard / scoring beyond ✅/❌.
- Editing a challenge after creation (only owner can delete before deadline).

Reply "go" to build, or tell me what to change.