# Secure Firebase Setup

This is a fresh Firebase project, separate from the old CalConnect. Do dev first, then repeat for prod.

## 1. Projects and access

1. Create two projects: `calconnect-dev` and `calconnect-prod` (match `.firebaserc`). Never point dev builds at prod.
2. Firebase console → Project settings → Users and permissions. Give each member the least role needed: devs get Viewer or Firebase Develop Admin on **dev only**; only 2 to 3 people (PM + backend lead) get Editor/Owner on **prod**. Turn on 2-step verification for every Google account with access.
3. Use a club Google account or Google Workspace as project owner so access survives graduation. Add a second Owner.

## 2. Authentication

1. Build → Authentication → Sign-in method: enable **Email/Password** only. Leave Email link, Google, and anonymous off for now.
2. Settings → User actions: turn on **Email enumeration protection** and keep "Create (sign-up)" enabled.
3. Settings → Authorized domains: remove anything you do not own. Keep `localhost` in dev only.
4. Templates → Email address verification: set a clear sender name ("CalConnect") and customize the message. Optionally use a custom sender domain once you own one.
5. Settings → Password policy (if available on your plan): require 10+ characters and enforce on sign-up. The app already requires 10+ client-side, but the server setting is the real control.
6. Upgrading to Identity Platform (it has a free tier) unlocks MFA and blocking functions. Worth considering before prod.

The app uses Firebase's own `sendEmailVerification`. Verification is only trusted after the API checks it (see `POST /auth/complete-verification`): the API reads the user from the Admin SDK, confirms `emailVerified`, matches the domain against the `schools` collection, then sets custom claims `{ verified: true, schoolId }`. Clients cannot set claims.

## 3. Firestore

1. Build → Firestore Database → Create database, **production mode**, location near your users (e.g. `nam5` or `us-west2` for California). Location cannot be changed later.
2. Install the CLI and log in: `npm i -g firebase-tools && firebase login`.
3. Deploy rules and indexes from this repo:
   ```bash
   firebase use dev
   firebase deploy --only firestore:rules,firestore:indexes
   ```
4. Seed data (schools, subjects, question bank). The seed script refuses to run unless you pass an explicit flag:
   ```bash
   # prod needs application-default credentials: gcloud auth application-default login
   FIREBASE_PROJECT_ID=calconnect-dev npm --workspace services/api run seed -- --prod
   ```
5. Turn on **point-in-time recovery** (Firestore → Disaster recovery) and a daily backup schedule on prod.

What the rules in `firebase/firestore.rules` enforce:

| Collection | Client read | Client write |
|---|---|---|
| `schools` | any signed-in user | never |
| `subjects` | verified users at that school | never |
| `subjects/*/questions` (answer key) | **never** | never |
| `users/{uid}` | owner only | owner, only name, bio, questionnaire, availability, wantsToTutor |
| `profiles/{uid}` (public tutor card) | verified, same school, active | never (server only) |
| `qualifications`, `attempts`, `reviews`, `reports` | owner of qualification only; others never | never |
| `sessions/{id}` | participants | never (API handles transitions) |
| `sessions/{id}/messages` | participants | participants, only when session is accepted/completed, own `senderId`, ≤1000 chars |
| everything else | denied | denied |

Everything that grants trust (verification claims, tutor qualification, ratings, session state) is written only by the API using the Admin SDK, which bypasses rules. That is why a stolen client or a modified app cannot make itself a tutor.

## 4. App Check (blocks fake clients)

1. Build → App Check. Register each app: Web with reCAPTCHA Enterprise, Android with Play Integrity, iOS with App Attest.
2. The JS SDK supports App Check on web only. For native, add `@react-native-firebase/app-check` (requires a development build, not Expo Go). Plan this for the iOS/Android release.
3. Roll out in this order: send tokens from the client, watch the App Check metrics for a week, then click **Enforce** on Firestore. On the API, set `REQUIRE_APP_CHECK=true` once clients send the `X-Firebase-AppCheck` header (add it in `apps/mobile/src/lib/api.ts` with `getToken(appCheck)`).

## 5. Secrets and service accounts

- No service-account JSON in git (`.gitignore` blocks `serviceAccount*.json`). On Cloud Run the API uses its attached service account via Application Default Credentials, so no key file exists at all.
- Give that service account only `roles/datastore.user` and `roles/firebaseauth.admin`.
- Client Firebase config values (`EXPO_PUBLIC_FIREBASE_*`) are not secrets. Real protection is rules + App Check + API checks.
- Store `AI_SERVICE_KEY` in Secret Manager and mount it into both services (32+ random characters, enforced in production).
- Turn on GitHub secret scanning and push protection for the repo.

## 6. Deploy the API and matching service (Cloud Run)

```bash
gcloud run deploy calconnect-api --source services/api --region us-west1 \
  --set-env-vars NODE_ENV=production,FIREBASE_PROJECT_ID=calconnect-prod,CORS_ORIGINS=https://app.calconnect.example,AI_SERVICE_URL=https://calconnect-ai-xxxx.a.run.app \
  --set-secrets AI_SERVICE_KEY=ai-service-key:latest --allow-unauthenticated

gcloud run deploy calconnect-ai --source services/ai --region us-west1 \
  --set-secrets AI_SERVICE_KEY=ai-service-key:latest --no-allow-unauthenticated
```

The matching service is private: only the API (with its service account granted `roles/run.invoker`) can call it, in addition to the shared key. If you keep it public during early testing, the key header is the only gate.

## 7. Monitoring and cost safety

- Billing → Budgets & alerts: set a monthly budget with alerts at 50/90/100%.
- Cloud Logging alert on API 5xx rate and on repeated 401/429 from one IP.
- Review `reports` weekly: `npm --workspace services/api run admin -- reports`.
- Suspend a user: `npm --workspace services/api run admin -- suspend <uid>`. This revokes sessions, flips the verified claim, and hides their tutor profile.

## 8. Opening a new college

1. Add the school to `data/seed/schools.json` with `status: "waitlist"` and its email domains (include subdomains only if the school uses them; `cs.school.edu` already matches `school.edu`).
2. Map its course codes in `subjects.json` under `courses.<schoolId>`.
3. Flip it live: `npm --workspace services/api run admin -- school-status <schoolId> active`.
4. Tutors only match students at the same school.

## Security checklist before launch

- [ ] Rules deployed on prod; rules tests pass in CI against the emulator
- [ ] Email enumeration protection on; password policy set
- [ ] App Check enforced for Firestore (and web client sends tokens to the API)
- [ ] Two Owners, everyone on 2-step verification, devs not Editor on prod
- [ ] PITR + backups on; budget alerts on
- [ ] `CORS_ORIGINS` lists only your real app origins
- [ ] Question bank has 40+ questions per subject, reviewed by someone who knows the course
- [ ] Privacy policy and terms published; account deletion works (`DELETE /me`)
- [ ] Reviewed with UC Berkeley / your advisor for any campus policy on student tutoring, payments, and use of the school name (see `docs/DESIGN_SYSTEM.md`)
