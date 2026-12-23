# Verification and Tutor Vetting

Two separate questions: **is this person really a student at that college**, and **does this tutor actually know the subject**.

## 1. School verification

Flow (all enforced server-side):

1. Sign up with email + password. The app only accepts `.edu` addresses as a UX hint; the real check is on the server.
2. Firebase sends a verification link. Clicking it proves the person controls that inbox.
3. The app calls `POST /auth/complete-verification`. The API re-reads the user via the Admin SDK, requires `emailVerified`, and matches the email domain against `schools.emailDomains` (exact or subdomain match, so `evilberkeley.edu` and `berkeley.edu.evil.com` fail; covered by unit tests).
4. The school must be `active`. Others return a waitlist message.
5. The API sets custom claims `{ verified: true, schoolId }`. Firestore rules and every API route require them.

What this proves: the person has access to a mailbox at that school's domain.
What it does not prove: that they are currently enrolled. Alumni and staff often keep `.edu` addresses, and some schools reuse or forward addresses.

Hardening options, in order of effort:

| Option | Effort | Gain |
|---|---|---|
| Periodically re-verify (e.g. each term) by re-sending a verification email | Low | Catches expired accounts |
| Ask for expected graduation year at onboarding; auto-expire after it | Low | Reduces stale alumni |
| School SSO (SAML/OIDC via Identity Platform) | Medium, needs school IT | Real enrollment status |
| Partnership with a department or campus tutoring center to vouch for tutors | Medium | Strong tutor trust signal |

## 2. Tutor knowledge check (per subject)

Each subject has a bank of multiple-choice questions at `subjects/{id}/questions` that clients can never read. When a user applies:

1. `POST /vetting/start` picks `testLength` random questions and shuffles the answer order for each. The correct answer positions live only in the server-side `attempts` document.
2. The client gets prompts and choices only, plus a deadline.
3. `POST /vetting/submit` grades on the server. The pass mark is 80%. Submitting after the time limit (plus a 30 second grace) fails the attempt.
4. Pass: a `qualifications/{uid}_{subject}` record (valid 12 months) is created and the tutor appears in matches for that subject. Fail or expire: 72 hour cooldown before retrying that subject.
5. Safeguards: one open attempt per subject at a time, 10 test starts per IP per hour, the test refuses to run unless the bank has at least 2x `testLength` questions.

Ongoing quality control after the test:

- Only students who completed a session can review. Reviews update the tutor's average.
- A tutor with 5+ reviews and an average under 3.0 is automatically moved to `under_review` and hidden from matches.
- Any user can report a tutor ("Not knowledgeable", harassment, etc.). Review with `npm --workspace services/api run admin -- reports`.
- Qualifications expire after 12 months and need a retake. Run `admin expire-qualifications` daily (Cloud Scheduler hitting a Cloud Run job, or a GitHub Actions cron) to remove expired subjects from tutor profiles.

### Honest limits

- A multiple-choice test on a phone can be looked up or shared. Randomized subsets, shuffled options, a time limit, and a large bank make that harder, not impossible. The review system and reports are the backstop.
- A test measures knowledge, not teaching ability. That is what the session reviews are for.
- **The seed bank (10 questions per subject, test length 5) is for development only.** For launch use 40+ questions per subject, a test length of 15 to 20, and keep adding questions as old ones leak. Set `testLength` and `timeLimitMin` per subject in `data/seed/subjects.json` and re-run the seed.

### Writing good questions

- Ask for reasoning about a concept or small piece of code, not trivia or definitions that are one search away.
- Four plausible choices; wrong answers should be common mistakes.
- Mix difficulty: roughly 30% easy, 50% medium, 20% hard.
- Have a TA, a past course staff member, or a professor review each bank before it goes live.
- Never paste real exam questions. Write original ones.

### Stronger tutor verification to add later

1. **Grade evidence**: tutor uploads an unofficial transcript or grade screenshot, an admin approves it, and the profile shows a "Course verified" badge. Needs Cloud Storage with private rules (`storage.rules` already denies everything by default) and an admin review queue.
2. **Staff vouching**: course staff or professors can endorse tutors from a short invite link.
3. **Trial session**: the first 3 sessions of a new tutor are flagged, with extra weight on early reviews.
4. **Live or coding component**: for CS subjects, add a short coding exercise graded against hidden tests.

## 3. Roles summary

| Who | Can do | Gate |
|---|---|---|
| Anyone | Sign up | Valid email + password |
| Verified student | Search tutors, book, message, review | `verified` claim for an active school |
| Tutor for subject X | Appear in matches for X, accept sessions | Passed test for X, not expired, profile `active` |
| Admin | Suspend users, resolve reports, open schools | CLI with Admin SDK credentials (no admin UI yet) |
