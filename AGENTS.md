# LockedIn

- Colours, shadows and type come from tokens in `src/styles.css`; no colour values in components. Why: one place keeps contrast at WCAG AA.
- Use `src/components/ui` (`Button`, `Field`, `EmptyState`, `LoadingState`, `Badge`, `Dialog`, `Sheet`) before hand-building a control. Why: states and touch sizes are handled there.
- Backend calls live in `src/lib/api` and `src/lib/*.functions.ts`, never in new screens or components. Why: the backend moves to AWS Amplify.
- Record every batch, including new data, access and storage needs, in `docs/HANDOFF.md`. Why: Codex integrates from it.
