# Architecture

```
Expo app ──(Firebase Auth SDK)──> Firebase Auth
   │  ├──(Firestore SDK, rules-protected)──> Firestore   (own user doc, sessions, messages)
   │  └──(HTTPS + ID token)──> API (Express) ──(Admin SDK)──> Auth + Firestore
                                   └──(HTTPS + service key)──> Matching service (FastAPI)
```

The client talks directly to Firestore only for things it may safely read or write (own profile fields, sessions it belongs to, chat messages). Anything that creates trust or changes shared state goes through the API.

## Request flow

1. Sign up → verification email → `POST /auth/complete-verification` sets claims → client force-refreshes its ID token.
2. Onboarding → `PUT /me` stores profile + questionnaire + availability.
3. Tutor path: `POST /vetting/start` → `POST /vetting/submit` → qualification + public `profiles/{uid}` created.
4. Student path: `POST /matches {subjectId}` → API loads same-school active tutors for that subject → matching service scores → top N returned with a score breakdown.
5. `POST /sessions` → tutor accepts via `POST /sessions/:id/accept` → chat opens (Firestore) → tutor completes → student reviews.

## API

All routes except `/health` and `/schools` need `Authorization: Bearer <Firebase ID token>`. Revoked tokens are rejected. Verified-only routes also need the `verified` and `schoolId` claims.

| Method | Path | Purpose |
|---|---|---|
| GET | `/schools` | Public list of schools and status |
| POST | `/auth/complete-verification` | Domain check, sets claims |
| GET / PUT / DELETE | `/me` | Profile, update (also syncs tutor card), delete account |
| GET | `/subjects` | Subjects offered at your school |
| GET | `/vetting/status` | Your qualifications and cooldowns |
| POST | `/vetting/start`, `/vetting/submit` | Knowledge check |
| POST | `/matches` | Ranked tutors for a subject |
| POST | `/sessions` | Request a session |
| POST | `/sessions/:id/{accept,decline,cancel,complete}` | State transitions (checked in a transaction) |
| POST | `/sessions/:id/review` | Student rates a completed session |
| POST | `/reports` | Report a user |

Protections: helmet, CORS allowlist, 50 KB body limit, global and per-route rate limits, zod validation on every body, optional App Check.

## Firestore data model

- `schools/{id}`: name, emailDomains[], status (`active`|`waitlist`), timezone
- `subjects/{id}`: name, description, schoolIds[] (`*` for all), courses{schoolId: codes[]}, testLength, timeLimitMin; subcollection `questions/{id}`: prompt, choices[], answerIndex
- `users/{uid}`: email, schoolId, displayName, bio, wantsToTutor, questionnaire, availability[], status
- `profiles/{uid}`: public tutor card: schoolId, displayName, bio, questionnaire, availability, subjects[], ratingAvg, ratingCount, sessionsCompleted, status
- `qualifications/{uid_subject}`: score, passedAt, expiresAt, status
- `attempts/{id}`: uid, subjectId, items[{qid, order[]}], status, score, timestamps
- `sessions/{id}`: studentId, tutorId, participants[], schoolId, subjectId, slot, date, mode, note, status, names, reviewed; subcollection `messages`
- `reviews/{sessionId}`, `reports/{id}`: server only

Availability slots are strings like `mon-18` (Monday 6pm, school local time, one hour).

## Matching (services/ai)

Subject match is a hard filter in the API. The matching service then scores each tutor from 0 to 1:

| Component | Weight | How |
|---|---|---|
| Availability overlap | 0.30 | shared slots / 3, capped at 1 |
| Teaching/learning preferences | 0.25 | 1 minus mean distance on structure, pace, energy, feedback (1 to 5 scales) |
| Learning style | 0.20 | 1.0 if equal, else 0.4 |
| Tutor track record | 0.15 | Bayesian average rating (prior 4.0 with weight 5) / 5 |
| Session format | 0.10 | 0 only when one wants online and the other in-person |

This is a transparent, explainable scorer, not a trained model. The weights are hypotheses (the design doc's open question on how to weight compatibility). Next step for the AI/Data subteam: log each match shown, whether a session was requested, accepted, completed, and the rating, then fit weights with logistic regression and A/B test against these defaults. Edit `services/ai/app/scoring.py` (`WEIGHTS`) and run `pytest`.

If the matching service is down or unset, the API falls back to ranking by track record so the app keeps working.

## Known gaps

- Chat messages are written by clients directly; rules validate shape and participants but cannot rate-limit or moderate content. If abuse appears, route messages through the API or a Cloud Function.
- No admin web UI yet (CLI only).
- No push notifications or calendar sync.
- Dates are chosen from the tutor's recurring weekly slots; there is no conflict detection between two sessions in the same slot.
- Mobile App Check attestation needs a native build (see SETUP_FIREBASE.md).
