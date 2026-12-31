# LOCKEDIN 2.0 — MASTER PRODUCT REVAMP & DEVELOPMENT SPECIFICATION

## 1. Project context and objective

You are working on LockedIn, an existing social accountability application built around personal commitments, sealed progress submissions, delayed reveals and meaningful accountability.

This is not a request to build another generic habit tracker, productivity dashboard or social media application.

LockedIn's fundamental philosophy is:

**Post to commit, not to perform.**

The application should encourage users to work toward their goals, document honest progress without immediate social judgment, remain accountable to themselves and their trusted circle, and eventually revisit their journey through meaningful reveals.

The current application already contains a functional foundation, but its design, navigation, user experience, functionality, accessibility, consistency and security require a comprehensive overhaul.

Treat the existing application as a functional prototype that needs to mature into a polished, production-quality product.

Your role is to act as a senior product designer, HCI specialist, frontend engineer, software architect and quality assurance engineer.

Do not simply implement surface-level aesthetic changes. Evaluate the entire product experience, identify problems, improve the existing features and make every interaction feel intentional.

---

## 2. Critical project constraints

The existing LockedIn application has separately undergone an AWS Amplify Gen 3 migration through Codex.

The following capabilities have already been implemented and tested locally in the AWS development version:

- Amplify-managed authentication.
- PostgreSQL database integration.
- Row-level security and server-side authorization.
- Personal lock creation.
- Text-based sealed submissions.
- Deadline-enforced reveal access.
- Private photo, video and voice-note storage through an S3-compatible local implementation.
- Friendships and group challenges.
- Membership and invitation authorization.
- Final Drop and Highlights access restrictions.
- Regression and database validation tests.

This Lovable project is our product design and frontend development environment. Its source code will subsequently be retrieved and selectively integrated into the AWS version.

Therefore:

- Preserve the existing application and its essential functionality.
- Do not blindly replace the entire architecture.
- Do not assume Supabase will remain the final production backend.
- Separate presentation components from backend-specific data-access logic.
- Avoid introducing unnecessary Supabase-specific architectural dependencies.
- Document every database, authentication, storage, API or authorization requirement introduced by a new feature.
- Keep frontend components modular and reusable.
- Do not expose environment variables, service credentials, administrative keys or sensitive user data.
- Do not provision AWS resources directly.
- Do not enable paid services.
- Do not publish the application without my explicit approval.
- Do not delete or reset existing user data.
- Do not make destructive database changes without explaining their consequences and receiving approval.
- Preserve existing migration history.
- Use synthetic test data where necessary.
- Maintain compatibility with a later AWS Amplify, PostgreSQL and private S3 integration.

If an existing feature has an unsafe implementation, improve its design and document the backend security requirement rather than providing a misleading visual-only fix.

The project has a strict zero out-of-pocket development and deployment budget.

---

## 3. Product philosophy and experience

LockedIn should provide a complete emotional and functional journey:

1. Commit to something meaningful.
2. Define a deadline and audience.
3. Document honest progress.
4. Seal evidence.
5. Focus on the work rather than social validation.
6. Wait for the reveal.
7. Revisit the journey.
8. Reflect on the actual outcome.
9. Begin the next commitment.

Every feature should support this journey.

The experience should feel:

- Intentional.
- Personal.
- Premium.
- Emotionally meaningful.
- Trustworthy.
- Minimal without feeling empty.
- Motivating without being manipulative.
- Social without becoming performative.
- Easy to understand without lengthy instructions.

Avoid:

- Generic SaaS dashboard aesthetics.
- Excessive gamification.
- Unnecessary social comparison.
- Meaningless leaderboards.
- Excessive notifications.
- Repetitive cards and statistics.
- Confusing terminology.
- Unnecessary technical jargon.
- Overwhelming users with too many options.
- Features that exist purely to increase engagement.

---

# PART A — VISUAL DESIGN AND CREATIVE DIRECTION

## 4. Establish a comprehensive visual design system

Preserve and significantly refine the existing black-and-copper visual identity.

The desired aesthetic is a combination of:

- Premium editorial design.
- Restrained cinematic atmosphere.
- Modern minimalism.
- Digital vault-inspired details.
- Human, expressive typography.
- Raw and authentic visual storytelling.

The application should have a recognizable identity rather than resembling a generic AI-generated application.

### Color system

Create a consistent color-token architecture containing:

- Background colors.
- Primary and secondary surfaces.
- Elevated surfaces.
- Primary brand accent.
- Primary and secondary text.
- Muted text.
- Borders and separators.
- Focus indicators.
- Interactive states.
- Success states.
- Warning states.
- Error states.
- Disabled states.

Use the existing copper or muted bronze accent as the brand's primary visual identity.

Do not use multiple competing accent colors without a functional reason.

Reserve:

- Green for success and confirmed outcomes.
- Amber for warnings or deadlines requiring attention.
- Red for errors, destructive actions or genuine failures.
- Copper for primary interactions and brand expression.

Ensure all colors remain readable and accessible.

### Typography

Develop a consistent typography hierarchy.

Preserve the use of expressive serif typography, such as Instrument Serif, for:

- Major headings.
- Meaningful commitments.
- Reveal moments.
- Personal reflections.
- Emotional storytelling.

Use Inter or the existing functional sans-serif typography for:

- Navigation.
- Forms.
- Buttons.
- Body content.
- System messages.
- Settings.
- Explanations.

Use monospaced typography selectively for:

- Countdown timers.
- Timestamps.
- Receipt identifiers.
- Technical data where appropriate.

Improve:

- Font-size consistency.
- Line heights.
- Letter spacing.
- Text contrast.
- Reading comfort.
- Hierarchy between titles and supporting information.

Reduce excessive uppercase text and tiny 10–11px labels.

Important actions and information must remain comfortably legible on mobile devices.

### Spacing and layout

Establish a systematic spacing scale.

Improve:

- Section separation.
- Card padding.
- Alignment.
- Empty space.
- Component density.
- Visual balance.
- Vertical rhythm.
- Consistent page margins.

Do not make every piece of information its own rounded rectangular card.

Use appropriate combinations of:

- Open layouts.
- Lists.
- Timelines.
- Sections.
- Cards.
- Dividers.
- Media-focused compositions.

Information should be grouped according to its purpose.

### Components

Create reusable component styles for:

- Primary buttons.
- Secondary buttons.
- Destructive buttons.
- Icon buttons.
- Input fields.
- Dropdowns.
- Selection controls.
- Tabs.
- Navigation items.
- Cards.
- Status indicators.
- Empty states.
- Loading skeletons.
- Confirmation dialogs.
- Bottom sheets.
- Toast notifications.
- Media viewers.
- Countdown timers.
- Progress indicators.

Every component should support appropriate states:

- Default.
- Hover.
- Focus.
- Pressed.
- Selected.
- Disabled.
- Loading.
- Error.
- Success.

Standardize icons, icon sizes and stroke weights.

---

## 5. Motion and microinteractions

Introduce refined, purposeful motion that makes LockedIn feel responsive and high quality.

Improve the following interactions:

### Sealing experience

When a user successfully seals a submission:

- Provide immediate visual feedback.
- Use a brief and satisfying sealing animation.
- Clearly communicate that the server accepted the submission.
- Display the receipt and reveal information.
- Avoid making the user wait unnecessarily for an animation.

### Reveal experience

Create a distinctive reveal interaction that communicates the significance of unlocking a commitment.

The reveal should feel emotionally rewarding without becoming excessively theatrical.

### General motion

Improve:

- Page transitions.
- Button presses.
- Selection changes.
- Progress updates.
- Media transitions.
- Loading experiences.
- Drawer and modal transitions.
- Success confirmations.

Support optional haptic feedback on compatible devices.

Respect reduced-motion preferences and avoid motion that interferes with accessibility or task completion.

Animations must never substitute for meaningful system feedback.

---

# PART B — NAVIGATION AND INFORMATION ARCHITECTURE

## 6. Simplify the existing navigation

The current application contains six main navigation destinations:

- Vault.
- Drops.
- Seal.
- Group.
- Friends.
- You.

Reconsider this structure and consolidate it into the following proposed five destinations:

### Vault

The user's personal accountability dashboard.

### Drops

Upcoming and completed reveals.

### Seal

The central action for creating commitments and submitting evidence.

### Circle

Friends, requests, accountability partners and group challenges.

### You

Personal history, statistics, settings and account management.

Keep notifications accessible through the main application header.

Preserve existing functionality while reducing navigation complexity.

The central Seal action should have greater visual prominence than ordinary navigation destinations.

### Navigation behavior

- Maintain consistent navigation across the application.
- Highlight the correct active section when visiting nested routes.
- Preserve scroll position when returning from detail views.
- Make browser back navigation work predictably.
- Return users to the actual previous screen instead of always returning them to Vault.
- Support direct links to appropriate screens.
- Handle unauthorized or unavailable links gracefully.
- Avoid trapping users inside forms or multi-step flows.
- Keep relevant actions accessible without requiring unnecessary navigation.

On desktop, consider an adaptive sidebar or other appropriate layout rather than simply centering the mobile application inside an excessively wide empty canvas.

---

# PART C — SCREEN-BY-SCREEN PRODUCT IMPROVEMENTS

## 7. Authentication and onboarding

Improve the current username and password authentication experience.

### Authentication interface

- Use persistent labels instead of relying entirely on placeholders.
- Add accessible show/hide password functionality.
- Explain username requirements before submission.
- Provide clear password requirements.
- Support password managers and browser autofill.
- Prevent duplicate form submissions.
- Display meaningful loading feedback.
- Use understandable authentication error messages.
- Avoid exposing sensitive technical error details.

### Account recovery

Introduce a proper password recovery experience backed by a verified recovery mechanism in production.

Do not assume that synthetic email addresses constitute a valid recovery channel.

Do not allow an administrator to manually assign a user's normal password.

Document any authentication changes required by the final Amplify implementation.

### Onboarding

Create a short, optional onboarding journey that explains:

1. What a Lock is.
2. What a Seal is.
3. What a Drop or Reveal is.
4. Who can see submitted progress.
5. What happens when a deadline is reached.

Avoid lengthy tutorials.

Provide a clearly labeled sample commitment or demonstration experience using fictional data.

Users should be able to understand LockedIn through interaction rather than reading excessive explanatory text.

---

## 8. Vault — personal dashboard

The Vault should feel like the user's personal accountability space, not a conventional social media homepage.

### Primary information

Prioritize:

- Active commitments.
- Upcoming deadlines.
- Commitments requiring a check-in.
- Recent successful seals.
- Newly available reveals.
- Relevant activity from the user's circle.

### Fix existing inconsistent state

The current Vault implementation can count expired goals as active.

Correct this using a consistent commitment lifecycle shared throughout the application.

The Vault, Profile, Drops and Group screens must agree on whether a commitment is active or revealed.

### Improve active locks

Each active commitment should clearly communicate:

- Commitment title.
- Category.
- Deadline.
- Remaining time.
- Number of submitted receipts.
- Current state.
- Audience where appropriate.
- Next meaningful action.

Provide a contextual Add Seal action directly from an active lock.

A user should not need to navigate through several screens simply to submit a check-in for an existing commitment.

### Feed experience

Separate personal commitments from social activity.

Reconsider the existing Fresh Seals and Daily feed structure.

Daily activity should strengthen accountability rather than encourage endless scrolling or immediate performative posting.

Reduce repetitive sealed-placeholder cards.

Where appropriate, combine multiple submissions into a compact commitment summary.

### Empty states

A new user with no active commitments should see a clear first action.

Distinguish:

- No commitments yet.
- No friends yet.
- No recent activity.
- Content loading.
- Content unavailable.
- Failed data retrieval.

Never display misleading empty states simply because a request has not completed.

---

## 9. Lock creation experience

Separate commitment creation from evidence submission while maintaining a smooth journey between them.

### Commitment setup

Allow the user to specify:

- Commitment title.
- Category.
- Optional description.
- Motivation or personal reason.
- Optional measurable success criterion.
- Start time.
- Deadline.
- Audience.
- Reveal format.
- Optional check-in frequency.

Use progressive disclosure so creating a simple lock remains quick.

Advanced settings should not overwhelm first-time users.

### Deadline selection

Improve the existing duration slider.

Provide:

- Common duration presets.
- Custom duration.
- Exact date and time selection.
- A clearly displayed timezone.
- A final readable summary of the opening date.

Avoid forcing users to estimate dates mentally.

The server must ultimately determine and enforce the authoritative deadline.

### Audience selection

Provide understandable privacy options:

- Only me.
- Selected trusted friends.
- A specific group.
- Other explicitly supported audiences.

Default to privacy-preserving settings.

Clearly explain:

- Who can see that a receipt exists.
- Who can see the actual proof.
- When the content becomes accessible.
- Whether access can be revoked.
- Whether the owner may preview their own finalized receipts.

Adding a friend must not silently grant access to all historical private commitments unless explicitly permitted by product policy.

### Reveal formats

Retain and clarify:

**Reel:** All permitted submissions appear in chronological order.

**Final Drop:** Only the final eligible submission appears in the shared reveal.

**Highlights:** Only the explicitly selected moments appear.

The current implementation of Highlights uses the last three posts instead of meaningful user selection. Replace this with a clear and intentional selection mechanism.

Prefer letting users mark highlights when submitting evidence.

If no highlights have been selected, clearly communicate the outcome instead of silently exposing unselected content.

Ensure the chosen reveal format is enforced by the backend, not merely hidden through frontend filtering.

### Confirmation

Before starting a commitment, provide a concise review containing:

- Goal.
- Audience.
- Deadline.
- Reveal format.
- Relevant commitment rules.

Users must understand which decisions become immutable after starting.

Support cancellation and draft preservation before the commitment is finalized.

---

## 10. Seal composer

The Seal composer is a central interaction in LockedIn and should receive substantial design attention.

It should be quick enough for frequent use but powerful enough to document meaningful progress.

### Submission types

Support:

- Text.
- Photos.
- Videos.
- Voice notes.
- Captions.
- Mixed-media submissions.

### Composer improvements

- Clearly identify the destination commitment.
- Display the remaining commitment time.
- Show media previews before sealing.
- Allow attachments to be reordered or removed.
- Display relevant file sizes and recording duration.
- Provide accessible audio recording controls.
- Provide video preview and playback.
- Handle unsupported formats appropriately.
- Handle camera and microphone permission denial.
- Provide file selection alternatives.
- Preserve drafts when possible.
- Warn before abandoning unsaved content.
- Prevent blank submissions.
- Prevent duplicate sealing.
- Disable invalid actions appropriately.

### Upload experience

Provide distinct upload states:

- Preparing.
- Uploading.
- Finalizing.
- Successfully sealed.
- Interrupted.
- Failed.

Display useful progress feedback.

Allow appropriate cancellation and retry.

Do not report that evidence has been sealed until the backend has accepted and finalized the receipt.

A failed or interrupted upload must never produce a false success confirmation.

### Privacy and review

Before submission, clearly communicate:

- The destination commitment.
- The audience.
- The reveal date.
- Whether the content can be previewed by its author.
- Whether the submission will be included in Highlights.
- Which actions become unavailable after sealing.

Preserve the existing owner-preview policy unless an explicit product decision changes it:

The author may preview their own sealed receipts, but other viewers must satisfy the relevant deadline and authorization rules.

Team organizers must not receive special permission to preview another member's sealed content before the deadline.

### Successful sealing

Provide a meaningful confirmation containing:

- Commitment name.
- Receipt number or identifier.
- Accepted submission time.
- Reveal date.
- Confirmation that the submission has been recorded.

Guide the user naturally back to the relevant commitment.

---

## 11. Drops and reveals

The reveal experience should be LockedIn's signature product moment.

### Drops overview

Separate:

- Upcoming reveals.
- Newly revealed commitments.
- Historical reveals.
- Commitments with no submissions.

Display readable opening dates and countdowns.

Automatically refresh the relevant state when a deadline passes.

Do not require users to manually restart the application simply because a commitment has unlocked.

### Reveal player

Build one coherent media playback experience for:

- Text.
- Photos.
- Videos.
- Audio recordings.
- Mixed media.

Provide:

- Clear previous and next controls.
- Accessible progress indicators.
- Current receipt position.
- Original submission timestamp.
- Original caption.
- Appropriate playback controls.
- Loading and retry states.
- Consistent media sizing.
- Full-view options where useful.

Do not allow invisible navigation overlays to block video or audio controls.

Keep the chronological narrative intact.

Preserve original timestamps and captions.

### Reveal formats

Apply Reel, Final Drop and Highlights consistently throughout every relevant screen.

The final AWS backend must enforce what is eligible to be returned.

Unselected content must not appear through another feed, media request, direct link, comment response or alternate screen.

### Reflection experience

After a commitment reveals, introduce a meaningful reflection stage.

Allow users to describe the actual outcome:

- Completed.
- Partially completed.
- Not completed.
- Optional personal reflection.
- What changed?
- What did you learn?
- What would you do differently?

Keep the original sealed evidence separate from the reflection.

A user who submitted three receipts did not necessarily achieve their stated goal.

Never equate submission count with successful achievement.

Provide an optional action to create a follow-up commitment.

---

## 12. Circle, friends and group challenges

Consolidate social functionality into a clear Circle section.

Suggested internal categories:

- Friends.
- Requests.
- Challenges.

### Friend discovery

Improve:

- Username search.
- Search feedback.
- Loading states.
- Existing friendship recognition.
- Incoming and outgoing requests.
- Request cancellation.
- Accepted and declined states.

If an existing friend is searched, display their existing relationship rather than implying they do not exist.

### Social permissions

Provide understandable controls for:

- Accepting requests.
- Removing friends.
- Blocking users.
- Reporting inappropriate behavior.
- Understanding visibility changes.
- Managing access to existing commitments.

Use confirmation or undo for reversible destructive actions where appropriate.

### Accountability partners

Allow users to invite trusted people to witness their accountability journey.

Avoid granting unnecessary access to sensitive content.

An accountability partner may see meaningful commitment progress without automatically seeing the underlying sealed evidence.

### Group challenges

Improve group setup and management.

Support:

- Group titles.
- Descriptions.
- Shared deadlines.
- Invitations.
- Membership states.
- Participant roles.
- Individual progress.
- Group-level progress.
- Leaving a group.
- Revoking access where authorized.

Display each member's contribution independently.

Distinguish:

- Submitted evidence.
- No evidence submitted.
- Self-reported achievement.
- Partial completion.

Avoid shaming language or misleading success indicators.

### Social interaction philosophy

Encouragement should be meaningful rather than competitive.

Reconsider the existing Hype reaction system.

Simplify reactions if necessary and give them clear purposes.

Prioritize encouragement and post-reveal reflection over public popularity metrics.

Messaging should be included only if it genuinely supports accountability and is correctly supported by the final backend.

Do not expose nonfunctional messaging or group attachment controls.

---

## 13. Profile, personal history and settings

The Profile screen should provide meaningful insight into the user's journey rather than simply displaying arbitrary statistics.

### Personal overview

Display:

- Active commitments.
- Total accepted seals.
- Completed reveals.
- Personal reflections.
- Meaningful consistency information.
- Pinned memories or commitments.

### Activity calendar

Fix the existing weekly streak visualization.

It currently derives filled days from streak length, which can misrepresent actual calendar activity.

Build the calendar from genuine recorded check-in dates using the appropriate timezone.

### Streaks and scores

Evaluate whether the existing Vault Score provides genuine user value.

If retained:

- Explain how it is calculated.
- Make it consistent.
- Prevent fraudulent manipulation.
- Separate it from actual goal achievement.
- Avoid unnecessary competitive comparisons.

Streak freezes must not create fictitious submissions or alter historical receipts.

### Personal archive

Introduce a meaningful history of:

- Previous commitments.
- Revealed journeys.
- Reflection entries.
- Personal milestones.
- Pinned achievements.
- Optional personal insights.

Support search and filtering as the user's history grows.

### Settings

Provide a dedicated settings experience for:

- Account information.
- Profile editing.
- Privacy.
- Audience preferences.
- Notifications.
- Appearance where appropriate.
- Accessibility.
- Security.
- Account recovery.
- Data export.
- Account deletion.
- Help and support.

Keep sensitive account operations appropriately protected.

---

# PART D — DISTINCTIVE PRODUCT FEATURES

## 14. Prioritize features that strengthen the core concept

Consider the following features in order of product relevance.

### High priority

**Personal commitment timeline**

A chronological reconstruction of a person's progress rather than an ordinary social feed.

**End-of-lock reflection**

An opportunity to compare the original intention, documented evidence and actual outcome.

**Accountability partners**

Trusted people who can support progress without encouraging performative posting.

**Meaningful reveal experience**

Make the reveal moment the emotional conclusion of the commitment.

### Medium priority

**Commitment templates**

Reusable starting points for:

- Academic goals.
- Fitness.
- Career development.
- Creative projects.
- Personal growth.
- Side projects.

**Personal consistency insights**

Help users understand patterns in their own progress using genuine data.

**Memory Vault**

A personal archive of meaningful journeys and past commitments.

**Time capsules**

Optional messages to one's future self that become accessible at a defined time.

### Lower priority

- Advanced reminders.
- Complex messaging.
- Additional gamification.
- Sophisticated social analytics.
- Advanced notification systems.

Do not implement all features merely because they are listed.

Evaluate their usefulness, implementation complexity, accessibility, security implications and compatibility with the eventual AWS backend.

Prioritize a smaller number of exceptionally well-executed features over a large number of unfinished ones.

---

# PART E — HUMAN-COMPUTER INTERACTION REQUIREMENTS

## 15. Apply Nielsen's Ten Usability Heuristics

These principles must directly influence the implementation.

### 1. Visibility of system status

Always communicate meaningful system states.

Examples:

- Upload progress.
- Sealing confirmation.
- Remaining commitment time.
- Invitation status.
- Connection status.
- Reveal availability.

### 2. Match between system and the real world

Use language that reflects the user's goals.

Explain product-specific terminology through natural context.

Avoid exposing internal database terminology or technical implementation details.

### 3. User control and freedom

Allow users to:

- Exit unwanted flows.
- Cancel drafts.
- Remove unsubmitted attachments.
- Control their audience.
- Manage notifications.
- Review privacy settings.
- Reverse suitable actions.

Do not undermine intentional commitment immutability.

### 4. Consistency and standards

Ensure consistent:

- Navigation.
- Typography.
- Icons.
- Status colors.
- Form behavior.
- Button hierarchy.
- Interaction patterns.
- Terminology.

### 5. Error prevention

Prevent errors before they happen.

Use:

- Input validation.
- Appropriate constraints.
- Confirmation dialogs.
- Safe defaults.
- Clear deadline information.
- Disabled invalid actions.

### 6. Recognition rather than recall

Keep relevant information visible.

Users should not have to remember:

- Their chosen audience.
- Their reveal format.
- Their deadline.
- The destination commitment.
- The previous step's important decisions.

### 7. Flexibility and efficiency of use

Support both first-time and experienced users.

Introduce:

- Quick check-ins.
- Contextual actions.
- Reusable templates.
- Appropriate shortcuts.
- Optional advanced controls.

### 8. Aesthetic and minimalist design

Every visual element should contribute to the user's task or understanding.

Remove redundant:

- Badges.
- Explanatory text.
- Statistics.
- Decorations.
- Repeated controls.

### 9. Help users recognize, diagnose and recover from errors

Error messages must be:

- Understandable.
- Specific.
- Constructive.
- Relevant to the attempted action.

Provide a clear recovery action where possible.

### 10. Help and documentation

Provide contextual help for:

- Sealing.
- Privacy.
- Deadlines.
- Reveal formats.
- Account recovery.
- Streaks.
- Group membership.

Avoid overwhelming users with unnecessary documentation.

---

## 16. Apply Norman's design principles

Implement the following throughout LockedIn:

### Discoverability

Important actions must be easy to find.

### Affordances

Interactive elements must communicate that they are interactive.

### Signifiers

Buttons, labels, icons and indicators must clearly communicate intended use.

### Mapping

Controls and their outcomes should correspond naturally.

### Feedback

Every meaningful interaction must produce appropriate feedback.

### Constraints

Prevent inappropriate or impossible actions.

Examples:

- Late submissions.
- Empty seals.
- Unauthorized reveals.
- Invalid invitations.

### Conceptual models

Maintain a clear relationship between:

- Lock: the commitment.
- Seal: the submitted evidence.
- Receipt: confirmation of acceptance.
- Drop: the opening event.
- Reveal: the permitted content playback.
- Reflection: the user's evaluation of the outcome.

These concepts must remain consistent throughout the product.

### Gulfs of Execution and Evaluation

Reduce the Gulf of Execution by making the intended action obvious.

For example, place an Add Seal action inside every active commitment.

Reduce the Gulf of Evaluation by clearly communicating the result of an action.

For example, show an accepted receipt after a successful seal.

---

## 17. Apply Shneiderman's Eight Golden Rules

Ensure the application:

1. Strives for consistency.
2. Supports universal usability.
3. Offers informative feedback.
4. Designs interactions with meaningful closure.
5. Prevents errors.
6. Permits easy reversal of appropriate actions.
7. Keeps users in control.
8. Reduces short-term memory load.

These rules must be applied practically to the actual user journeys rather than simply included in a design report.

---

## 18. Apply additional HCI concepts

### Fitts's Law

Make frequently used actions easy to reach and select.

Increase touch targets for important controls.

### Hick's Law

Reduce unnecessary options and use progressive disclosure.

### Gestalt principles

Use proximity, similarity, alignment and visual grouping to communicate relationships.

### Mental models

Ensure users can predict the consequences of their actions.

### Cognitive load

Avoid presenting too many competing actions, counters and decorative elements simultaneously.

### Progressive disclosure

Show essential information first and expose advanced options when needed.

### Error tolerance

Preserve user effort during interruptions, failures and accidental navigation.

### Learnability

A first-time user should understand the fundamental interaction without external assistance.

### Memorability

A returning user should quickly remember how to create, seal and reveal commitments.

---

# PART F — ACCESSIBILITY AND RESPONSIVENESS

## 19. Accessibility requirements

Target WCAG 2.2 AA accessibility.

Implement:

- Sufficient text and interface contrast.
- Visible keyboard focus.
- Logical keyboard navigation.
- Accessible input labels.
- Accessible validation feedback.
- Appropriate semantic headings.
- Screen-reader-friendly controls.
- Meaningful accessible names for icon buttons.
- Appropriate text alternatives.
- Reduced-motion preferences.
- Accessible media controls.
- Support for browser zoom and larger text.
- Comfortable touch targets, preferably approximately 44 × 44 CSS pixels for frequently used touch interactions.
- Status communication that does not rely solely on color.

Gestures must never be the only way to perform an important action.

Test accessibility across forms, navigation, modals, media playback and interactive overlays.

---

## 20. Responsive design

LockedIn must work properly across:

- Small mobile devices.
- Larger smartphones.
- Tablets.
- Laptops.
- Desktop monitors.

Ensure:

- No horizontal overflow.
- No clipped buttons.
- No inaccessible content.
- No overlapping elements.
- No text hidden by fixed navigation.
- No important controls covered by the keyboard.
- Appropriate safe-area handling.
- Comfortable reading widths.
- Adaptive media layouts.
- Appropriate desktop use of screen space.

Do not simply enlarge a mobile interface on desktop.

Create an adaptive experience that remains consistent with LockedIn's identity.

---

# PART G — SECURITY, PRIVACY AND DATA INTEGRITY

## 21. General security requirements

Security is a fundamental part of the product.

Do not treat hiding UI elements as authorization.

All sensitive operations must ultimately be enforced through the backend.

The final AWS implementation must verify permissions independently of all frontend controls.

Document security-sensitive changes for Codex.

### Authentication

Requirements:

- Managed authentication.
- Secure password recovery.
- Rate-limited authentication attempts.
- Protection against account enumeration.
- Secure session handling.
- Appropriate session expiration.
- Session revocation.
- Proper logout behavior.
- Clearing private cached information when accounts change.
- Additional authentication protections for administrators.

### Database security

Requirements:

- Row-level authorization.
- Server-side ownership verification.
- Server-side membership verification.
- Secure role management.
- Appropriate database constraints.
- Restricted privileged procedures.
- Validated data inputs.
- Protection against unauthorized record manipulation.
- Idempotent submission handling.
- Secure transaction behavior.

Users must not be able to grant themselves an administrative role, friendship or group membership through unauthorized requests.

### Sealing and deadline enforcement

The authoritative backend clock must determine:

- Whether a commitment is active.
- Whether sealing remains permitted.
- Whether a reveal is authorized.

Changing a device clock must not bypass these restrictions.

After a receipt has been accepted, ordinary users must not be able to silently modify its original content or timestamp.

Use appropriate privacy removal and moderation procedures rather than promising absolute permanence.

### Reveal authorization

Every sensitive content request must consider:

- Authenticated identity.
- Ownership.
- Current audience permissions.
- Membership.
- Deadline.
- Reveal format.
- Revocation status.

Do not rely solely on frontend filters.

### Private media storage

The final AWS implementation must use appropriate private Amazon S3 storage.

Requirements:

- No publicly accessible sealed-media bucket.
- Block Public Access.
- Encryption at rest.
- Secure transport.
- Restricted access policies.
- Authorized, appropriately short-lived media access.
- Server-side file validation.
- File size limits.
- Safe filenames.
- Private metadata handling.
- Cleanup of abandoned uploads.
- Safe media finalization.

Validate file contents or signatures where appropriate rather than trusting only extensions or client-reported MIME types.

Avoid leaking private information through image previews, filenames, caching, analytics, notifications or logs.

### Privacy controls

Users should understand:

- Who can access their content.
- When access is granted.
- What happens when someone is removed from their circle.
- What happens when membership is revoked.
- Whether the author can preview their own content.
- The limits of revoking already downloaded content.
- The relevant retention policy.
- How to request removal of sensitive information.

Do not describe the application as providing cryptographic time-locking or administrator-proof encryption unless those properties have actually been implemented and verified.

---

## 22. Existing security concerns to address

Review the current implementation for these specific concerns:

1. Reveal-format restrictions are sometimes applied through frontend filtering rather than exclusively through backend authorization.
2. The existing reveal server function can retrieve all posts before the frontend selects the appropriate format.
3. Administrative password-reset functionality allows an administrator to manually assign another user's password.
4. Administrative access is extremely broad.
5. Media validation currently relies partly on client-provided file extensions and MIME types.
6. Failed uploads may require better orphan-cleanup behavior.
7. Friendship and membership visibility rules must be consistently enforced across all access paths.
8. Credentials and private configuration must never be exposed through frontend bundles.
9. Error messages must not reveal unnecessary internal details.
10. Cached responses must not expose previous users' private data.

These are concerns observed in the Lovable implementation or areas requiring additional verification.

Some have already been addressed in the separate Phase 3 Amplify version.

Do not regress those existing security improvements.

---

# PART H — ADMINISTRATION AND AWS MANAGEMENT

## 23. Improve the administrative experience

The admin console should be a structured management tool rather than unrestricted god mode.

Proposed sections:

### Overview

- Application health.
- User statistics.
- Commitment statistics.
- Relevant activity summaries.

### Users

- Account status.
- Reports.
- Moderation actions.
- Secure account recovery.
- Appropriately authorized account removal.

### Content moderation

- Review legitimate reports.
- Apply authorized removals.
- Document moderation decisions.

### Groups

- Manage reported challenges.
- Address abusive group activity.
- Review relevant membership issues.

### Audit logs

Record important administrative actions.

Include:

- Authorized administrator.
- Action type.
- Timestamp.
- Relevant reason.
- Outcome.

Avoid storing unnecessary private content in these records.

### System health

Provide an appropriate interface for:

- Application errors.
- Backend connectivity.
- Database health.
- Storage availability.
- Deployment status.

Do not display fake system-health statistics when actual monitoring is unavailable.

### AWS usage

Prepare appropriate management interfaces or documentation for:

- Storage usage.
- Request usage.
- Backend availability.
- Hosting status.
- Cost visibility.

The actual AWS integration will be handled through Codex.

### Administrative security

- Apply role-based access control.
- Require server-side authorization for every privileged operation.
- Protect sensitive administrative accounts.
- Avoid exposing sealed user content by default.
- Replace manually assigned passwords with secure recovery mechanisms.
- Require confirmation for destructive actions.
- Prevent silent alteration of receipt history.
- Maintain reliable account and media cleanup procedures.
- Preserve auditability.

---

## 24. Final AWS architecture compatibility

The final production architecture is intended to use:

- React and TypeScript frontend.
- TanStack Start.
- AWS Amplify Gen 3 hosting.
- Amplify-managed authentication.
- Amplify PostgreSQL.
- PostgreSQL row-level security.
- Private Amazon S3 storage.
- Authenticated server functions.
- Appropriate AWS monitoring.
- GitHub version control.

Ensure newly implemented features can be separated from Lovable-specific services and integrated into this architecture.

Maintain clear abstractions between:

- UI components.
- Domain models.
- Data access.
- Authentication.
- Storage.
- Authorization.
- Business logic.

Do not tightly couple new UI components to Supabase-specific calls unnecessarily.

When adding a feature, document:

1. Required interface changes.
2. Required data fields.
3. Required API operations.
4. Required authorization policies.
5. Required storage behavior.
6. Required migrations.
7. Required AWS integration work.
8. Security and privacy considerations.

The final deployment management requirements include:

- Managed environment configuration.
- Secure secret handling.
- Versioned migrations.
- Least-privilege IAM.
- Appropriate monitoring.
- Storage lifecycle management.
- Backup and recovery procedures.
- Deployment rollback.
- Usage and cost monitoring.
- Actual cloud integration testing.

Do not claim that local emulator tests constitute verified production AWS integration.

---

# PART I — PERFORMANCE AND QUALITY ASSURANCE

## 25. Performance optimization

Improve:

- Initial loading time.
- Navigation responsiveness.
- Media loading.
- Query efficiency.
- Feed pagination.
- Image optimization.
- Video handling.
- Background request behavior.
- Database query efficiency.
- Loading placeholders.
- Layout stability.

Avoid unnecessary downloads and duplicate API requests.

Do not request sealed content before the user is authorized to receive it.

Use appropriate caching without introducing privacy leaks.

Handle slow internet connections gracefully.

Proposed performance targets:

- Largest Contentful Paint at or below 2.5 seconds.
- Interaction to Next Paint at or below 200 milliseconds.
- Cumulative Layout Shift at or below 0.1.

Measure these targets rather than assuming they have been achieved.

---

## 26. Error handling and system states

Establish a consistent state model throughout the application.

Every relevant feature must distinguish:

- Loading.
- Empty.
- Draft.
- Active.
- Uploading.
- Finalizing.
- Sealed.
- Revealed.
- Missed check-in.
- Unauthorized.
- Unavailable.
- Failed.
- Offline.

Do not use conflicting labels.

For example, do not show a commitment as simultaneously sealed and unlocked because the media is still loading.

Provide appropriate recovery actions.

The user should understand what happened and what to do next without needing technical knowledge.

---

## 27. Functional testing

Test the complete application journey.

### Authentication

- Account creation.
- Login.
- Logout.
- Invalid credentials.
- Account recovery where supported.
- Session restoration.

### Commitments

- Create a valid commitment.
- Reject invalid input.
- Choose an audience.
- Choose a deadline.
- Choose a reveal format.
- Preserve draft data.
- Confirm creation.

### Sealing

- Text-only submissions.
- Photo submissions.
- Video submissions.
- Voice-note submissions.
- Mixed submissions.
- Empty submissions.
- Duplicate requests.
- Unsupported files.
- Interrupted uploads.
- Retry behavior.
- Expired commitments.

### Reveals

- Upcoming reveals.
- Reveal at the deadline.
- Reel playback.
- Final Drop playback.
- Highlights playback.
- Empty commitments.
- Private commitments.
- Reflection.
- Media loading failures.

### Social functionality

- Friend search.
- Sending requests.
- Accepting requests.
- Declining requests.
- Removing friends.
- Blocking and reporting.
- Group invitations.
- Group membership.
- Group contribution.
- Leaving groups.

### Profile

- Accurate statistics.
- Accurate calendar activity.
- Avatar changes.
- Personal history.
- Pinned commitments.
- Privacy settings.

Do not consider a feature complete simply because its interface exists.

---

## 28. Security acceptance testing

Document and ultimately test the following scenarios in the AWS-integrated version:

- An unauthenticated visitor cannot retrieve private data.
- An unrelated account cannot retrieve restricted commitments.
- A user cannot alter another user's receipts.
- A viewer cannot retrieve sealed content before the permitted deadline.
- Team organizers cannot retrieve another member's sealed evidence early.
- Final Drop does not expose earlier unselected submissions.
- Highlights does not expose unselected submissions.
- Device clock changes do not bypass deadlines.
- Duplicate submission requests do not create duplicate receipts.
- Unauthorized role changes are denied.
- Unauthorized membership changes are denied.
- Private media cannot be accessed without appropriate authorization.
- Revoked users cannot make new authorized content requests.
- Invalid uploads are rejected appropriately.
- Account switching does not expose another account's cached information.
- Administrative operations are authenticated, authorized and auditable.

Do not claim that the application is completely secure solely because these controls are planned.

Security verification must be based on actual tests.

---

## 29. HCI usability evaluation

Prepare the application for usability testing with approximately 3–5 representative users.

They should be able to complete tasks without receiving unnecessary assistance.

Suggested tasks:

1. Create an account.
2. Explain LockedIn's purpose.
3. Create an academic commitment.
4. Select an audience and deadline.
5. Explain who can see the submitted evidence.
6. Seal a photo and text note.
7. Locate an upcoming reveal.
8. Invite a friend into a challenge.
9. Explain the difference between a Lock, Seal and Drop.
10. View a revealed commitment.
11. Submit a reflection.
12. Locate privacy and account settings.

Collect:

- Task completion rate.
- Task completion time.
- Errors.
- Hesitation.
- Assistance required.
- User satisfaction.
- Privacy comprehension.
- Observable points of frustration.

Do not fabricate usability results or testimonials.

Use the results to identify remaining problems and guide further improvements.

---

# PART J — HACKATHON READINESS

## 30. Competition context

LockedIn is being developed for the AWS Amplify Your Ideas Competition.

The competition evaluates:

- Technical innovation and originality.
- Craft and execution.
- Usefulness and impact.
- Creativity and storytelling.

All four criteria carry equal judging weight.

The application should demonstrate a meaningful and reliable solution rather than an excessive feature list.

The strongest demonstration should showcase:

- Creating a real commitment.
- Submitting and sealing progress.
- Showing that another authorized participant can witness the receipt without accessing the content early.
- Revealing the content at the permitted deadline.
- Reflecting on the original goal.

Prepare a judge-friendly demonstration experience using isolated synthetic data.

Do not introduce an early-reveal bypass into ordinary production commitments.

The final competition deployment, repository publication, demonstration video and article will be handled separately.

Do not publish anything or assume that prior-publication eligibility has been resolved.

---

# PART K — IMPLEMENTATION STRATEGY

## 31. Do not implement everything in one uncontrolled update

First, thoroughly inspect the existing application and prepare a structured implementation plan.

Identify:

- Existing working components.
- Components requiring improvement.
- Confirmed bugs.
- Potential security concerns.
- UX inconsistencies.
- Missing states.
- Reusable functionality.
- New backend requirements.
- Features that should be deferred.

Then organize development into the following batches.

### Batch 1 — Visual foundations

- Design tokens.
- Typography.
- Colors.
- Spacing.
- Component system.
- Interaction states.
- Accessibility foundations.

### Batch 2 — Navigation and information architecture

- Main navigation.
- Circle consolidation.
- Responsive application shell.
- Nested navigation.
- Settings organization.

### Batch 3 — Vault and commitment creation

- Personal dashboard.
- Accurate commitment states.
- Active commitment cards.
- Creation flow.
- Audience selection.
- Date and deadline selection.

### Batch 4 — Sealing and reveal experience

- Media composer.
- Draft handling.
- Review.
- Upload states.
- Receipt confirmation.
- Reveal player.
- Highlights and Final Drop UX.
- Reflection.

### Batch 5 — Circle and group functionality

- Friend discovery.
- Requests.
- Accountability partners.
- Group challenges.
- Contribution visibility.
- Social permissions.
- Reporting.

### Batch 6 — Profile and onboarding

- Personal history.
- Accurate statistics.
- Activity calendar.
- Settings.
- Account recovery UX.
- First-time experience.

### Batch 7 — Accessibility and responsiveness

- Mobile layouts.
- Desktop adaptation.
- Keyboard accessibility.
- Contrast.
- Screen-reader considerations.
- Accessible media interactions.

### Batch 8 — Administration, testing and polish

- Admin UX.
- Error states.
- Performance.
- Regression testing.
- Bug fixing.
- Final design consistency.
- AWS handoff documentation.

---

## 32. Development rules

Before implementing each batch:

1. Inspect the relevant existing implementation.
2. Identify dependencies and overlap with completed features.
3. Explain significant architectural changes.
4. Establish acceptance criteria.
5. Preserve a rollback point.

After implementing each batch:

1. Test the changed user journeys.
2. Check for regressions.
3. Check responsiveness.
4. Review accessibility.
5. Identify security-sensitive changes.
6. Document backend integration requirements.
7. Summarize actual changes.
8. Identify remaining issues.

Do not repeatedly rewrite stable functionality.

Do not modify unrelated components unnecessarily.

Avoid creating multiple competing implementations for the same feature.

Keep the codebase organized and maintainable.

Do not replace functioning backend behavior with fake frontend state merely to make the interface appear polished.

If a feature requires a backend capability that is unavailable in Lovable, explicitly document it for the AWS integration rather than pretending it is operational.

---

## 33. Required final handoff documentation

Maintain a structured handoff document throughout development containing:

- New and modified screens.
- Added functionality.
- Removed or consolidated functionality.
- Modified routes.
- New or changed components.
- Changes to data models.
- New API requirements.
- Database migration requirements.
- Authorization requirements.
- Storage requirements.
- Authentication requirements.
- Known implementation limitations.
- Security concerns.
- Deferred features.
- Test results.
- Outstanding bugs.
- Required AWS integration work.

The document must allow Codex to selectively integrate the completed Lovable changes into the existing Phase 3 Amplify implementation without blindly overwriting the functioning AWS backend.

---

## 34. Definition of success

LockedIn 2.0 is successful when it:

- Has a distinctive and cohesive visual identity.
- Feels polished, smooth and intentional.
- Is immediately understandable to first-time users.
- Reduces unnecessary navigation.
- Provides meaningful accountability functionality.
- Delivers an exceptional sealing and reveal experience.
- Works reliably across devices.
- Implements practical HCI principles.
- Provides accessible interaction patterns.
- Communicates privacy and permissions clearly.
- Preserves data integrity.
- Handles errors gracefully.
- Supports secure production integration.
- Remains compatible with the planned AWS architecture.
- Has no unresolved critical known security defects at release.
- Provides a compelling, authentic hackathon demonstration.

Above everything else, LockedIn should feel like a product with a purpose, rather than a collection of unrelated features.

## 35. Begin with planning

Do not make uncontrolled application changes immediately.

First return:

1. Your assessment of the existing application.
2. The confirmed problems you have identified.
3. Your proposed product and visual direction.
4. A prioritized implementation roadmap.
5. Any potentially incompatible architectural changes.
6. Features you recommend preserving, improving, removing or adding.
7. Security-sensitive changes requiring AWS integration.
8. Acceptance criteria for the first implementation batch.

Then proceed through the agreed development batches, preserving working functionality and allowing me to review major product decisions.

Treat this specification as the master direction for all subsequent LockedIn development.

The goal is not simply to make LockedIn look better.

The goal is to make LockedIn a genuinely exceptional, usable, trustworthy and memorable product.