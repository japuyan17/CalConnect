# CalConnect

**Verified peer tutoring for college students.** Students sign up with their school email, tutors pass a knowledge check in every subject they teach, and matches are ranked by availability, learning style and tutor track record.

Launching at UC Berkeley and built for multiple colleges from day one: each school is a record in the `schools` collection, not hard-coded.

## Features

- **School verification.** Email verification plus a domain match against the `schools` collection. Only the server can grant the `verified` and `schoolId` claims.
- **Tutor vetting.** A per-subject question bank that only the server can read. Each test draws a random subset with shuffled options, is graded server-side, and needs 80% to pass. There is a 72-hour retake cooldown, and qualifications expire after 12 months.
- **Smart matching.** A weighted score over availability (30%), preferences (25%), learning style (20%), tutor quality (15%, Bayesian) and mode (10%).
- **Sessions and chat.** Request, accept, message, complete, and review. Reviews feed tutor quality, and tutors with consistently low ratings are auto-hidden.
- **Safety tools.** User reports and an admin CLI to suspend users, review reports and close out schools.
- **UI.** Berkeley Blue and California Gold, light and dark mode, Fraunces and Inter fonts, navigation at the top. Runs on web, iOS and Android from one codebase.

## Tech stack

| Layer | Tools |
|---|---|
| App | Expo (SDK 58), expo-router, React Native Web, TypeScript |
| API | Node 22, Express 5, TypeScript, zod, firebase-admin, Vitest |
| Matching | Python, FastAPI, pydantic, pytest |
| Data and auth | Firebase Auth, Firestore (deny-by-default rules), Firebase Emulator Suite |
| Hosting | Firebase Hosting (web), Cloud Run (API and matching service), Secret Manager |

## Repository layout

```
apps/mobile/       Expo app (screens in app/, theme and components in src/)
services/api/      Express API, seed and admin scripts
services/ai/       FastAPI matching service (weights live in app/scoring.py)
firebase/          Firestore and Storage rules, indexes, rules tests
data/seed/         schools.json, subjects.json (question bank)
docs/              Setup, deployment, security and design docs
.github/           CI workflow and CODEOWNERS
```

## Run it locally

You don't need a real Firebase project. Requirements: Node 22+, Python 3.11+, Java 11+ (for the emulators), and `npm install -g firebase-tools`.

```bash
npm install
cp apps/mobile/.env.example apps/mobile/.env
```

Then open separate terminal tabs, each starting from the repo root:

| Tab | Commands |
|---|---|
| 1. Emulators | `mkdir -p .emulator-data` then `npm run emulators` |
| 2. API | `npm run seed:local` then `npm run api:emu` |
| 3. App | `npm run mobile`, then press `w` for the web app |
| 4. Matching (optional) | see `docs/DEPLOYMENT.md`, Part 2 |

The Auth emulator doesn't send email. Copy the verification link from tab 1, open it, then tap "I've verified my email" in the app. Sign up with a `@berkeley.edu` address, since Berkeley is the only active school.

Troubleshooting: if the emulators say a port is taken, stop the old process (`lsof -nP -iTCP:8080 -sTCP:LISTEN`). `auth/network-request-failed` means the emulators aren't running.

## Tests

```bash
npm test                                          # API and matching service
npm --workspace apps/mobile run typecheck         # app types
cd firebase/tests && npm install && npm test      # Firestore rules (needs the emulator)
```

## Deploy

Step-by-step instructions for GitHub, the production Firebase project, Cloud Run and Hosting are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). After the first deploy:

| Changed | Command |
|---|---|
| Website | `npm run deploy:web` |
| Security rules | `firebase deploy --only firestore --project prod` |
| API | rerun the Cloud Run deploy in `docs/DEPLOYMENT.md`, step 10 |

Never commit `.env`, `.env.production`, `env.prod.yaml` or `serviceAccount*.json`. The `.gitignore` covers them, but check `git status` before committing.

## Documentation

- [Deployment](docs/DEPLOYMENT.md): GitHub, local run, production
- [Firebase setup](docs/SETUP_FIREBASE.md): secure configuration and launch checklist
- [Verification and vetting](docs/VERIFICATION_AND_VETTING.md): how trust is established
- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN_SYSTEM.md): colors, type, spacing, dark mode
- [Design document](docs/DESIGN_DOC_v2.md)

## Before real users

- Expand the question bank to 40+ reviewed questions per subject. The seed set (10 each) is for development only.
- Publish a privacy policy and terms of service.
- Clear use of the Berkeley name and colors with your organization's advisor.
- Work through the checklist at the bottom of `docs/SETUP_FIREBASE.md`.

Known limitations: admin tasks are CLI-only, chat is not moderated, App Check isn't enabled in the client, and a `.edu` email proves inbox access rather than current enrollment.

## Contributing

1. Branch from `main`: `git checkout -b feature/your-feature`.
2. Test locally with the emulators.
3. Open a pull request. CI runs the tests, and CODEOWNERS requests review.
4. Merge, then deploy with the commands above.

## License

See [LICENSE](LICENSE).