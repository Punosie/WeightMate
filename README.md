<p align="center"><a href="https://weightmate.vercel.app"><img src="docs/images/hero.webp" alt="WeightMate on two phones: today's check-in with a trend line, and a family group with 83 of 90 check-ins" width="100%"></a></p>

<h1 align="center">WeightMate</h1>
<p align="center"><b>Weight wobbles. Mates don't.</b><br>The weight tracker you share with family and friends. You choose what they see.</p>
<p align="center"><a href="https://weightmate.vercel.app">Open the app</a> · <a href="https://weightmate.vercel.app/demo">Try the demo, no account needed</a></p>
<p align="center">
  <a href="https://github.com/Punosie/WeightMate/actions/workflows/ci.yml"><img src="https://github.com/Punosie/WeightMate/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <img src="https://img.shields.io/badge/React-19-2b3010" alt="React 19"> <img src="https://img.shields.io/badge/Express-5-2b3010" alt="Express 5"> <img src="https://img.shields.io/badge/Firestore-ffd84d" alt="Firestore"> <img src="https://img.shields.io/badge/license-MIT-b9c46a" alt="MIT license">
</p>

## What it does

| | |
| --- | --- |
| <img src="docs/images/today.webp" alt="Today page with the check-in card, trend, goal and weekly rhythm"> | **One number a day.** Check in with one tap, in kg, lb or stones. The trend line smooths out water, salt and sleep, so one odd morning changes nothing. |
| <img src="docs/images/group.webp" alt="A family group with a shared goal of 90 check-ins, members and an activity feed"> | **A goal for the whole family.** Invite people with a link, a QR code or their Google address. Everyone's check-ins count the same towards one number, and you can cheer each other on. |
| <img src="docs/images/progress.webp" alt="Progress page with 90 days of weights, the trend line and the target"> | **Your history, yours to keep.** Edit any day, import from other apps, export as CSV, download everything or delete it all. |
| <img src="docs/images/recap.webp" alt="A monthly recap picture next to the app in its dark theme"> | **A recap worth sharing.** A picture of your month, with weight details left out unless you turn them on. |

**Private by choice.** For each group you decide what it sees: only that you checked in, your progress as a percentage (the default), or your weight. The server applies this, so hidden numbers never reach another person's browser.

**Kind by design.** Three check-ins make a week count, so there is no streak to lose. Accounts are for adults, and targets in the underweight range are not accepted. WeightMate is not medical advice.

All people and numbers in the pictures are samples.

## How it is built

```mermaid
flowchart LR
  A["React app<br>Vercel"] -- "Google ID token" --> B["Express API<br>Render, Singapore"]
  B -- "firebase-admin" --> C[("Firestore<br>Singapore")]
  A -. "sign-in" .-> D["Firebase Auth"]
  B -. "checks token" .-> D
```

Each layer has its own [Zod](https://zod.dev) schemas and checks:

| Layer | What it checks | Where |
| --- | --- | --- |
| App | Forms before sending, API answers before showing | `Frontend/src/schemas` |
| API | ID token, params and body, membership, sharing level, rate limits | `Backend/src/schemas/http.js`, `Backend/src/services` |
| Database | Documents on every read and write. Rules refuse all direct browser access | `Backend/src/schemas/db.js`, `firestore.rules` |

`shared/contract-cases.json` holds good and bad examples that both the app and the API are tested against, so they can't drift apart.

**Stack:** React 19, Vite 8, Tailwind CSS 4, React Router 8, TanStack Query 5, Express 5, Firestore, Firebase Auth, Zod 4, Vitest, Playwright.

## Run it on your computer

You need Node.js 24 and Docker. No Firebase account is needed, because the emulators run in Docker.

```sh
git clone https://github.com/Punosie/WeightMate.git
cd WeightMate
docker compose up -d --wait

cd Backend
cp .env.example .env
npm ci
npm run dev

# in a second terminal
cd Frontend
cp .env.example .env.local
npm ci
npm run dev
```

Open http://localhost:5173. The sign-in button uses a test person instead of Google. To switch person, set `wm.testUser` in the browser's local storage to another email address.

## Tests

| Command | Folder | Covers |
| --- | --- | --- |
| `npm test` | `Backend` | Schemas, sign-in, sharing levels, groups, invites and simultaneous saves, against the Firestore emulator |
| `npm test` | `Frontend` | Trend, units, CSV files, schemas and page metadata |
| `npm run build && npm run test:e2e` | `Frontend` | Two people using the app together, on desktop and phone, plus an accessibility check of every page in both themes |

The backend and browser tests need the emulators.

## Deploy

1. Create a Firebase project with Google sign-in and a Firestore database, then publish `firestore.rules`.
2. Create a Render Blueprint from `render.yaml` and set `FIREBASE_SERVICE_ACCOUNT` to your service account JSON.
3. Import the repository in Vercel with `Frontend` as the root folder, and set the variables from `Frontend/.env.example` without `VITE_AUTH_EMULATOR`.
4. Add your domain to the authorized domains in Firebase Auth and to `CORS_ORIGINS` on Render.

## Contributing

Ideas and fixes are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). For security problems, follow [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). The fonts [Anybody](https://github.com/Etcetera-Type-Co/Anybody) and [Onest](https://github.com/googlefonts/onest) use the [SIL Open Font License](Frontend/public/fonts/LICENSE.txt).
