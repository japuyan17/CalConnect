# CalConnect Design Document (v2, Spring 2027)

**Purpose:** What we are building, why it matters, and how we will build it. This revises the Fall 2026 document: the app is now built for real users across colleges, with verified students and vetted tutors.

**Audience:** Students seeking tutors, students who want to tutor, and club members across design, frontend, backend, AI, and data.

---

## 1. Project Overview

**Title:** CalConnect
**Difficulty:** Intermediate to advanced. Adds trust and safety (verification, vetting, security rules) to the original full-stack + matching scope.

**Topics covered:** Frontend (Expo/TypeScript), backend (Express), Firebase security, authentication and verification, assessment design, recommendation/matching, UI/UX, APIs, search and filtering, testing and CI.

## 2. Project Description

CalConnect matches students with peer tutors who are (a) verified students of their college, (b) tested on the specific subject they teach, and (c) compatible with the student's schedule and learning preferences. It starts at UC Berkeley and is designed to open additional colleges by adding a record to the `schools` collection.

## 3. Problem & Motivation

Students find tutors through group chats, Discord, and word of mouth, with no way to know whether a tutor is a real student, knows the material, or fits how they learn. Would-be tutors cannot reach students. Past versions assumed trust; real use across colleges needs it to be built in.

## 4. Target Users & Use Cases

- **Student:** signs up with a school email, sets availability and learning preferences, searches "Data Structures", sees ranked verified tutors with shared time slots, requests a session, chats, reviews afterward.
- **Tutor:** verifies school email, passes a knowledge check for each subject, appears in matches, accepts requests, completes sessions, builds a rating.
- **Org / admin:** reviews reports, suspends accounts, opens new colleges.

## 5. Goals & Scope

**Goals**
- Production-quality launch at Berkeley with real users, architected for multiple colleges
- School-email verification enforced server-side
- Per-subject tutor knowledge check with server-side grading
- Explainable matching, with logging to learn weights from real outcomes
- Secure Firebase configuration (deny-by-default rules, server-only trust data, App Check)
- Berkeley-themed, accessible UI (WCAG AA contrast, 48 px targets)

**Non-goals (this semester)**
- Payments (tutoring is free or arranged outside the app)
- Video calls (sessions use the tutors' own links or campus locations)
- Native push notifications and calendar sync (stretch)
- Fully automated moderation

**Changes from v1:** multi-college support moved in-scope; verification and vetting added; "production-scale deployment" and "perfect AI accuracy" non-goals replaced with a scoped launch.

## 6. Tech Stack

- **Frontend:** Figma for design; Expo + TypeScript + expo-router (iOS, Android, web)
- **Backend:** Node.js / Express (TypeScript) on Cloud Run; Firebase Admin SDK
- **Data:** Firebase Auth + Firestore (decided; PostgreSQL dropped)
- **AI/Data:** Python FastAPI matching service; scoring in `services/ai/app/scoring.py`
- **Tooling:** GitHub (CI runs typechecks and tests on every PR), Firebase Emulator Suite, Notion for planning

## 7. System Flow

1. User signs up with a school email and receives a verification link
2. API confirms the email and school, grants `verified` + `schoolId` claims
3. User completes onboarding: preferences, availability, "I also want to tutor"
4. Tutors take the knowledge check per subject; pass mark 80%; retake after 72 h
5. Student picks a subject; API gathers same-school qualified tutors and asks the matching service to rank them
6. Student requests a session in a shared time slot; tutor accepts
7. Matched users chat; tutor marks the session complete; student reviews
8. Low ratings and reports trigger review or suspension

## 8. Features & Deliverables

| Feature | Owner | Status in repo |
|---|---|---|
| Auth + school verification | Backend, Frontend | Implemented |
| Profiles + onboarding questionnaire | Frontend, Design | Implemented |
| Tutor knowledge check (per subject) | Backend, AI/Data | Implemented; **question banks need writing** |
| Matching and ranking | AI/Data, Backend | Implemented (rule-based, tunable) |
| Scheduling (weekly slots) | Frontend, Backend | Implemented (no conflict detection) |
| Messaging | Frontend, Backend | Implemented (Firestore, no moderation) |
| Reviews, reports, suspension | Backend | Implemented (CLI admin) |
| Admin web dashboard | Backend, Design | Not started |
| Course/grade evidence badge | Backend, Design | Not started (see vetting doc) |
| App Check on native | Frontend | Not started |
| Push notifications, calendar sync | Frontend | Stretch |

## 9. Timeline (13 weeks)

- **Weeks 1 to 2:** Onboard, set up Firebase dev/prod, run the repo locally, assign owners, start question banks
- **Weeks 3 to 5:** Figma high-fidelity matching the design tokens; backend hardening; rules tests in CI; question banks for 5 launch subjects (40+ questions each, reviewed by course staff)
- **Weeks 6 to 8:** Frontend polish against Figma; matching logging; admin tooling; App Check; security review
- **Weeks 9 to 10:** Closed beta with 20 to 30 Berkeley students and 5 to 10 tutors; fix issues
- **Weeks 11 to 12:** Open Berkeley launch; measure; tune weights
- **Week 13:** Final presentation; handoff docs; open a second college as a pilot

## 10. Team & Expectations

Same structure as v1 (8 to 12 members): Frontend 2 to 4, Backend 2 to 4, AI/Data 1 to 3, Design 1 to 2, PM 3. Folder ownership is in `.github/CODEOWNERS`. 4 to 6 hours per week, weekly standup, PR review required, blockers raised early.

## 11. Risks & Challenges

| Risk | Mitigation |
|---|---|
| Tutors cheat or share the knowledge check | Large banks, random subsets, time limits, reviews and reports as backstop; add transcript evidence later |
| Weak question quality | Course-staff review; track per-question pass rates and retire bad ones |
| `.edu` email does not prove current enrollment | Re-verify each term, graduation-year expiry, school SSO later |
| Too few tutors per subject at launch | Recruit through existing tutoring orgs and course staff before launch |
| Safety (in-person meetups, harassment) | Public-place guidance, report button, fast suspension, clear conduct policy |
| Brand and campus-policy conflicts | Check name and logo use and tutoring/payment rules with the org advisor before launch |
| Privacy and compliance (student data, minors) | Collect minimum data, 18+ only, publish privacy policy, support account deletion |
| Team lacks security experience | Rules tests in CI, security checklist in `SETUP_FIREBASE.md`, one security reviewer per PR touching `firebase/` or auth |

## 12. Open Questions & Proposed Defaults

These are proposals for the team to ratify in week 1.

- **How should compatibility be weighted?** Start with the weights in `ARCHITECTURE.md`; collect session outcomes; fit and A/B test by week 8.
- **Free or paid?** Free in v2 (no payments handled). Revisit after launch.
- **Online, in-person, or hybrid?** Hybrid, chosen per session. In-person in public campus spaces only.
- **What questionnaire predicts success?** Unknown. The current questions (style, structure, pace, energy, feedback) are hypotheses; compare against post-session ratings.
- **Will students share preference data?** Test in beta; the form is short, and only tutors' cards are visible to other users.
- **Will enough tutors join?** Gate each subject's launch on a minimum number of qualified tutors.
- **Does compatibility improve outcomes?** Measure repeat-session rate and ratings for high-score vs low-score matches.
- **Who may use the Berkeley name and colors?** Confirm with the advisor (see `DESIGN_SYSTEM.md`).
