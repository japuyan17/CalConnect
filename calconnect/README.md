# CalConnect

Peer tutoring for college students. Every user is verified with a school email, every tutor passes a per-subject knowledge check, and matches are ranked on availability, learning preferences, and tutor track record.

Launches at UC Berkeley; built for multiple colleges from day one (each school is a record in the `schools` collection).

## Structure

```
calconnect/
├── apps/mobile/            Expo + TypeScript app (iOS, Android, web). Owner: Frontend + Design
│   ├── app/                Screens (expo-router): (auth), (tabs), onboarding, vetting, session
│   └── src/                theme/ (Berkeley tokens), components/, auth/, lib/ (firebase, api, types)
├── services/
│   ├── api/                Node + Express + Firebase Admin. Owner: Backend
│   │   ├── src/routes/     auth, me, subjects, vetting, matches, sessions, reports
│   │   ├── src/lib/        school matching, grading, slots (unit tested)
│   │   └── scripts/        seed.ts, admin.ts (suspend users, review reports)
│   └── ai/                 FastAPI matching service. Owner: AI/Data
│       ├── app/            scoring.py (weights live here), schemas.py, main.py
│       └── tests/
├── firebase/               firestore.rules, storage.rules, indexes, rules tests
├── data/seed/              schools.json, subjects.json (question bank)
├── docs/                   SETUP_FIREBASE, VERIFICATION_AND_VETTING, ARCHITECTURE, DESIGN_SYSTEM, DESIGN_DOC_v2
└── .github/                CI workflow, CODEOWNERS
```

## Run locally (no real Firebase needed)

Requires Node 22+, Python 3.12+, Java 11+ (for the Firebase emulators), and `npm i -g firebase-tools`.

```bash
npm install

# 1. Emulators (Auth 9099, Firestore 8080, UI 4000)
npm run emulators

# 2. Seed schools, subjects, question bank (new terminal)
npm run seed:local

# 3. API
cp services/api/.env.example services/api/.env
export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
npm run api

# 4. Matching service (optional; the API falls back to rating-only ranking without it)
cd services/ai && python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
AI_SERVICE_KEY=change-me-long-random-string uvicorn app.main:app --port 8000

# 5. App
cp apps/mobile/.env.example apps/mobile/.env
npm run mobile
```

The Auth emulator does not send real email. When you sign up, the verification link is printed in the terminal running `npm run emulators`; open it, then tap "I've verified my email" in the app.

## Tests

```bash
npm test                              # API unit tests + matching service tests
npm --workspace apps/mobile run typecheck
cd firebase/tests && npm install && npm test   # Firestore rules (needs emulator)
```

## Before real users

Work through `docs/SETUP_FIREBASE.md` (security checklist at the bottom) and expand the question bank (`docs/VERIFICATION_AND_VETTING.md`). The seed bank is 10 questions per subject, which is only enough for development.
