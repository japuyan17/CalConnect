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
├── docs/                   DEPLOYMENT, SETUP_FIREBASE, VERIFICATION_AND_VETTING, ARCHITECTURE, DESIGN_SYSTEM, DESIGN_DOC_v2
└── .github/                CI workflow, CODEOWNERS
```

## Run locally (no real Firebase needed)

Requires Node 22+, Python 3.12+ (3.11 works), Java 11+ (for the Firebase emulators), and `npm i -g firebase-tools`.

```bash
npm install
mkdir -p .emulator-data
npm run emulators          # tab 1: Auth 9099, Firestore 8080, UI 4000
npm run seed:local         # tab 2, once per fresh emulator data
npm run api:emu            # tab 2: API on :8787
cp apps/mobile/.env.example apps/mobile/.env
npm run mobile             # tab 3, press "w" for the web app
```

The Auth emulator does not send real email: copy the verification link from the emulators tab, open it, then tap "I've verified my email".

Full walk-through, including optional matching service, GitHub setup and production deployment: **`docs/DEPLOYMENT.md`**.

## Tests

```bash
npm test                              # API unit tests + matching service tests
npm --workspace apps/mobile run typecheck
cd firebase/tests && npm install && npm test   # Firestore rules (needs emulator)
```

## Before real users

Work through `docs/SETUP_FIREBASE.md` (security checklist at the bottom) and expand the question bank (`docs/VERIFICATION_AND_VETTING.md`). The seed bank is 10 questions per subject, which is only enough for development.
