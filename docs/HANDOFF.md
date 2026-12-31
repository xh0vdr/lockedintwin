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

**Known limitations, by planned batch**
- S: reveal formats enforced only on screen; deadlines editable through the API; push alerts rejected; data kept after logout.
- 2: six navigation items; nested screens are not highlighted; phone-width desktop.
- 3: expired commitments counted as live; empty messages can appear while loading; hand-built form fields not yet using `Field`.
- 4: reveal tap zones cover media controls; Highlights cannot be chosen.
- 6: weekly calendar drawn from streak length; login fields lack visible labels.
- 7: small inline links and comment controls in the Daily feed are below 44px.
