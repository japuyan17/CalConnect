# Put CalConnect in GitHub, run it locally, and deploy it as a website

```
Browser ──> Firebase Hosting (static site built from apps/mobile)
   │
   └──> API on Cloud Run ──> Firestore + Firebase Auth
              └──> Matching service on Cloud Run (private, called with a Google identity token)
```

Cost: Hosting, Auth and Firestore have free tiers. Cloud Run needs the **Blaze (pay as you go)** plan, but it scales to zero, so a club-sized app usually costs little to nothing. Set a budget alert (Part 3, step 1) so a surprise can't happen.

---

## Part 1: Put the project in your GitHub repo

These steps assume your repo is `~/Documents/GitHub/CalConnect` and the project currently sits in a nested `calconnect/` folder inside it.

1. Stop anything running (Ctrl+C in each terminal tab).
2. Delete generated folders so you don't copy thousands of files:
   ```bash
   cd ~/Documents/GitHub/CalConnect
   rm -rf calconnect/node_modules calconnect/apps/mobile/node_modules calconnect/services/api/node_modules \
          calconnect/services/ai/.venv calconnect/.emulator-data calconnect/apps/mobile/.expo
   ```
3. Move everything up one level (this includes hidden files like `.github` and `.gitignore`). It replaces the repo's `README.md` and the stray `package-lock.json`, and leaves `LICENSE` alone:
   ```bash
   cp -R calconnect/. .
   rm -rf calconnect
   ls -a
   ```
   You should now see `apps`, `services`, `firebase`, `docs`, `package.json` directly in the repo folder.
4. Apply the latest update zip from the same folder (adjust the path to where you saved it):
   ```bash
   unzip -o ~/Downloads/calconnect-update-2.zip
   ```
5. Reinstall dependencies and recreate the Python environment:
   ```bash
   npm install
   cd services/ai && python3 -m venv .venv && source .venv/bin/activate
   pip install -r requirements-dev.txt && deactivate && cd ../..
   cp apps/mobile/.env.example apps/mobile/.env
   ```
6. Commit on a branch and open a pull request:
   ```bash
   git checkout -b v2-revamp
   git add -A
   git status
   ```
   Read the `git status` list. It must **not** show `node_modules`, `.env`, `.env.production`, `env.prod.yaml`, `.emulator-data` or any `serviceAccount*.json`. If one appears, stop and fix `.gitignore` before continuing. Then:
   ```bash
   git commit -m "CalConnect v2: verified tutors, vetting, dark mode, web deploy"
   git push -u origin v2-revamp
   ```
   On GitHub, open the "Compare & pull request" banner, get a teammate to review, and merge. CI (`.github/workflows/ci.yml`) runs the tests on the PR. In Settings > Branches, protect `main` so changes need a PR.

---

## Part 2: Run it locally

Open each in its own terminal tab, from the repo root.

| Tab | Command | Notes |
|---|---|---|
| 1 | `mkdir -p .emulator-data` then `npm run emulators` | First time only for the mkdir. Data persists between runs. If the import folder errors, use `firebase emulators:start --project calconnect-dev` once. |
| 2 | `npm run seed:local` then `npm run api:emu` | Seed once per fresh emulator data. API runs on http://localhost:8787 |
| 3 | `npm run mobile`, then press `w` | App at http://localhost:8081 |
| 4 (optional) | `cd services/ai && source .venv/bin/activate && AI_SERVICE_KEY=change-me-long-random-string-0000 uvicorn app.main:app --port 8000` | Without it the API ranks by rating only. To use it, stop `api:emu` and restart it with `AI_SERVICE_URL=http://localhost:8000 AI_SERVICE_KEY=change-me-long-random-string-0000` added in front. |

Sign-up emails are not sent by the emulator. Copy the verification link from Tab 1's output.

To try dark mode, use the "Dark mode" link in the header, or switch your OS to dark appearance.

---

## Part 3: Deploy for real users

Replace `YOUR_PROJECT_ID` everywhere. Project IDs are global, so `calconnect-prod` may be taken; pick one and edit `prod` in `.firebaserc` to match.

### Step 0: Install and sign in
```bash
brew install --cask google-cloud-sdk
gcloud auth login
firebase login
export PROJECT_ID=YOUR_PROJECT_ID
export REGION=us-west1
```
Keep this terminal for all of Part 3. Do **not** run Part 3 in a tab where you exported the emulator variables (`FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST`); they would send your commands to the local emulator. Run `unset FIRESTORE_EMULATOR_HOST FIREBASE_AUTH_EMULATOR_HOST` to be safe.

### Step 1: Create the Firebase project, billing and a budget
1. https://console.firebase.google.com > Add project > use the ID above. Turn Google Analytics off for now.
2. Project settings > Usage and billing > upgrade to **Blaze**. Use a club or team billing account if possible, not a personal card.
3. In https://console.cloud.google.com/billing/budgets create a budget (for example $10/month) with alerts at 50%, 90% and 100%.
4. Add a second Owner under Project settings > Users and permissions, so access survives graduation.

### Step 2: Authentication
Build > Authentication > Get started > enable **Email/Password** only. Then follow `docs/SETUP_FIREBASE.md` section 2 (email enumeration protection, password policy, email template sender name).

### Step 3: Firestore
Build > Firestore Database > Create database > **production mode**, region near your users (for California: `nam5` or `us-west2`). The region cannot be changed later.

### Step 4: Register the web app and save its config
1. Project settings > General > Your apps > the `</>` Web icon > register (no Hosting setup needed here).
2. Copy the config values into a new file:
   ```bash
   cp apps/mobile/.env.production.example apps/mobile/.env.production
   ```
   Fill in the API key, auth domain, project ID, storage bucket, sender ID and app ID. Leave `EXPO_PUBLIC_API_URL` for step 10. Keep `EXPO_PUBLIC_USE_EMULATORS=0`.

These values are not secrets; Firestore rules, App Check and the API protect your data.

### Step 5: Deploy the security rules and indexes
```bash
firebase use --add     # pick your project, alias it "prod"
firebase deploy --only firestore --project prod
```
Indexes take a few minutes to build. The Firestore console shows their status.

### Step 6: Seed production data (schools and question bank)
```bash
gcloud auth application-default login
gcloud auth application-default set-quota-project $PROJECT_ID
FIREBASE_PROJECT_ID=$PROJECT_ID npm --workspace services/api run seed -- --prod
```
Expected output: `Seeded 4 schools and 5 subjects`. Check Firestore in the console. Only UC Berkeley is `active`.

### Step 7: Turn on the Google Cloud services
```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com --project $PROJECT_ID
```
If a later build fails with a permission error, run:
```bash
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member "serviceAccount:$PROJECT_NUMBER-compute@developer.gserviceaccount.com" --role roles/cloudbuild.builds.builder
```

### Step 8: Service accounts and the shared secret
```bash
API_SA=calconnect-api@$PROJECT_ID.iam.gserviceaccount.com
AI_SA=calconnect-ai@$PROJECT_ID.iam.gserviceaccount.com
gcloud iam service-accounts create calconnect-api --project $PROJECT_ID
gcloud iam service-accounts create calconnect-ai --project $PROJECT_ID
for role in roles/datastore.user roles/firebaseauth.admin; do
  gcloud projects add-iam-policy-binding $PROJECT_ID --member "serviceAccount:$API_SA" --role $role
done
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create ai-service-key --data-file=- --project $PROJECT_ID
for sa in $API_SA $AI_SA; do
  gcloud secrets add-iam-policy-binding ai-service-key --member "serviceAccount:$sa" \
    --role roles/secretmanager.secretAccessor --project $PROJECT_ID
done
```

### Step 9: Deploy the matching service (private)
```bash
gcloud run deploy calconnect-ai --source services/ai --region $REGION --project $PROJECT_ID \
  --service-account $AI_SA --no-allow-unauthenticated \
  --set-secrets AI_SERVICE_KEY=ai-service-key:latest --max-instances 3
```
Answer `Y` if it offers to create an Artifact Registry repository. Then allow only the API to call it:
```bash
AI_URL=$(gcloud run services describe calconnect-ai --region $REGION --project $PROJECT_ID --format 'value(status.url)')
gcloud run services add-iam-policy-binding calconnect-ai --region $REGION --project $PROJECT_ID \
  --member "serviceAccount:$API_SA" --role roles/run.invoker
echo $AI_URL
```

### Step 10: Deploy the API
```bash
cp services/api/env.prod.example.yaml services/api/env.prod.yaml
```
Edit `services/api/env.prod.yaml`: set `FIREBASE_PROJECT_ID`, put your real `.web.app` and `.firebaseapp.com` URLs in `CORS_ORIGINS`, and uncomment `AI_SERVICE_URL` with the value of `$AI_URL`. Then:
```bash
gcloud run deploy calconnect-api --source services/api --region $REGION --project $PROJECT_ID \
  --service-account $API_SA --allow-unauthenticated \
  --env-vars-file services/api/env.prod.yaml \
  --set-secrets AI_SERVICE_KEY=ai-service-key:latest --max-instances 5
API_URL=$(gcloud run services describe calconnect-api --region $REGION --project $PROJECT_ID --format 'value(status.url)')
curl $API_URL/health
curl -i $API_URL/subjects
```
`/health` should return `{"ok":true}` and `/subjects` should return `401` (needs a login). The API is public so browsers can reach it; every route except `/health` and `/schools` requires a Firebase login token, and requests are rate limited.

Put `$API_URL` into `apps/mobile/.env.production` as `EXPO_PUBLIC_API_URL`.

### Step 11: Build and deploy the website
```bash
npm run build:web
firebase deploy --only hosting --project prod
```
`build:web` first checks `.env.production` and refuses to build with demo keys, emulator mode, or a non-https API URL. The command prints your site URL, `https://YOUR_PROJECT_ID.web.app`.

If Firebase says no Hosting site exists, open Build > Hosting in the console, click Get started, then repeat the deploy.

### Step 12: Test as a real user
1. Open the site and sign up with a real `@berkeley.edu` address. The verification email arrives from `noreply@YOUR_PROJECT_ID.firebaseapp.com`. Check spam; university mail often quarantines it. Click the link, return to the site, tap "I've verified my email".
2. Finish onboarding, then take a knowledge check with a second account to confirm tutoring works end to end.
3. Check logs if something fails: `gcloud run services logs read calconnect-api --region $REGION --project $PROJECT_ID --limit 50`.

### Step 13: Custom domain (optional)
Hosting > Add custom domain, follow the DNS instructions. Then add the domain to `CORS_ORIGINS` in `env.prod.yaml`, redeploy the API with the same command as step 10, and add it under Authentication > Settings > Authorized domains.

### Updating later
- Website: `npm run deploy:web`
- API: rerun the step 10 deploy command
- Rules: `firebase deploy --only firestore --project prod`
- Questions or schools: edit `data/seed/*.json` and rerun step 6 (the seed replaces each subject's questions)

---

## Before you announce it

- [ ] Question banks: 40+ reviewed questions per subject and a test length of 15 to 20 (`docs/VERIFICATION_AND_VETTING.md`). The seed bank of 10 is for development only.
- [ ] Privacy policy and terms of service published and linked; 18+ only.
- [ ] Budget alerts set; `--max-instances` limits kept.
- [ ] Rules tests pass (`cd firebase/tests && npm install && npm test`).
- [ ] Go through the checklist at the bottom of `docs/SETUP_FIREBASE.md`, especially App Check and Firestore backups (point-in-time recovery).
- [ ] Run `admin expire-qualifications` daily (Cloud Scheduler or a GitHub Actions cron).
- [ ] Clear brand use with your org advisor (Berkeley name and colors, "CalConnect" name).
- [ ] Soft launch with 20 to 30 students and a few tutors first.

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Browser shows a CORS error | The site's exact URL is missing from `CORS_ORIGINS`. Update `env.prod.yaml` and redeploy the API. |
| Sign-up works but "verify" fails with 403 | The API can't reach Auth/Firestore. Check the service account roles from step 8 and `FIREBASE_PROJECT_ID`. |
| Everything signs out or shows "Invalid token" | The site is built against a different Firebase project than the API. Check `.env.production` and `env.prod.yaml`. |
| Matches ignore learning style (only rating ranking) | The API can't call the matching service. Check `AI_SERVICE_URL` and the `run.invoker` grant (step 9), then read the API logs. |
| `build:web` refuses to build | It lists what's wrong with `.env.production`. |
| Blank page after deploy | Open the browser console. Usually a missing or wrong `EXPO_PUBLIC_*` value; fix it and rebuild. |
