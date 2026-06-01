# LOCKEDIN Design System Overhaul — Phased Plan

This is a large overhaul. To keep it shippable and reviewable, I'll break it into 5 phases. **I'll start with Phase 1 once you approve** — then we go phase by phase so you can react to the look before I push further.

---

## Phase 1 — Foundation (biggest visual impact, lowest risk)
Touches `src/styles.css` + a small set of primitives. No business logic.

- Refined dark palette as semantic tokens (oklch in `src/styles.css`): bg-deep `#0A0A0A`, bg-raised `#0F0F0F`, bg-secondary `#131313`, border-subtle `#1A1A1A`, border-active `#2A2A2A`, accent green `#00FF88`, blue `#4A9FFF`, red `#FF4757`, gold `#FFD700`, text primary/secondary/tertiary.
- Typography tokens + utility classes: `.text-display`, `.text-body`, `.text-mono`, `.text-label`. Wire Inter + Space Grotesk + JetBrains Mono via Google Fonts.
- Spacing scale documented; standardize page/card/section padding.
- Safe-area utilities: `.safe-top`, `.safe-bottom`, `.pb-nav` (uses `env(safe-area-inset-*)`). Apply to top bar + bottom nav.
- Button variants in `src/components/ui/button.tsx`: primary (green), secondary (outlined), tertiary (text), icon (44px min). 150ms transitions, active scale 0.98, focus rings.
- Tiny `useHaptic()` hook with `light/medium/heavy/success` presets; wire into Button by default.

## Phase 2 — Core Surfaces
- Card primitive matching spec (bg-raised, border-subtle, radius 12, shadow).
- Input + Textarea restyle (focus border = green).
- Badge variants: category, status (active/revealed/missed).
- Bottom nav + top bar: safe-area aware, active state green, 44px targets, FAB seal button.
- Sealed tile component: deterministic gradient from post id, blur on media layer only, scrim, lock icon states, mono countdown.

## Phase 3 — Page Layouts
Apply the new system to: Vault home, Create/Seal modal, Drops, Friends, Profile, Group detail. No new features yet — just restructure to spec (sections, spacing, carousels, grids).

## Phase 4 — Functional Fixes (from your "Must/Should fix")
- Group goal posting: wire "Add Seal" on group detail (membership check on server fn).
- Progress bar uses `goal.created_at` → deadline window, not hardcoded 7d.
- Reveal formats: implement "final drop only" + "highlights pick" filters in the reveal view.
- Notifications tab: unread badge, mark-as-read on tap.
- Countdown color shift green → yellow (<6h) → red (<1h).

## Phase 5 — Motion & Polish
- Lock animation on seal (padlock grow+rotate, 400ms).
- Reveal animation (SVG vault crack + cascade, 600ms).
- Smooth countdown number transitions.
- Skeleton loading states.

---

## Explicitly out of scope (for now)
Push notifications backend, collab locks, time capsule, Vault Wrapped, custom categories, emoji picker, share-to-stories, streak freeze tokens, comment sealing rework. We can plan these separately after the visual system lands.

## Technical notes
- All colors as semantic tokens in `src/styles.css` (oklch). No raw hex in components.
- Fonts loaded via `<link>` in `__root.tsx` head.
- Haptics behind a hook so we can no-op on unsupported browsers.
- Each phase = its own commit-sized change you can review in the preview before I continue.

---

**Want me to start Phase 1 now?** Or trim/reorder phases first (e.g. do Phase 4 functional fixes before the visual work)?
