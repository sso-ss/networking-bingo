# Networking Bingo Template

A black-and-red, mobile-friendly 3×3 networking bingo app with **LOGO** and **BRAND NAME** placeholders. Korean and English are selected automatically from the browser’s preferred language, with a manual language switch that is remembered on the device.

## Try it on GitHub Pages

The included GitHub Pages version is a **browser-only demo**. You can register a name, open the admin dashboard without logging in, start a round, fill in names, finish two lines, inspect the board, and reset everything.

**Demo data stays in your browser. Different devices and browsers do not share participants, game state, or rankings.** A demo QR code opens an independent demo on another device. Real multi-device play requires the Cloudflare backend described below.

1. Upload this folder’s contents to a GitHub repository. `package.json` and `.github` must be at the repository root.
2. Use `main` as the default branch, or edit the branch name in `.github/workflows/pages.yml`.
3. Go to **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. Push to `main`, or run **Actions → Deploy bilingual demo to GitHub Pages → Run workflow**.
5. Open the URL shown by the successful deployment. Repository subpaths are supported; no hardcoded account or repository name is needed.

If the Pages workflow ran before Pages was enabled, enable it and run the workflow again.

### Demo walkthrough

- Register with a fictional name.
- Click **Admin / 관리자** to open the dashboard in another tab, then press **Start game / 게임 시작**. Keep the participant tab open so it stays online.
- Return to your participant tab and enter six different fictional names in the first two rows. Entries save when you leave a field or press Enter.
- Two completed rows, columns, or diagonals record a finish automatically and lock the board.
- Open Admin to inspect progress and rankings, or reset the game. Reset deletes registrations and requires a new name registration.
- You can also keep participant and admin views open in separate tabs of the same browser.
- Change **한국어 / English** at the top to test both languages. The interface and example bingo questions change together.

Use fictional names in the public demo. Browser demo entries are stored locally until you reset the game or clear the site’s browser storage.

## Run locally

Requires Node.js 22.13 or newer.

```sh
npm ci
npm run build:demo
npm run preview:demo
```

Open `http://127.0.0.1:4173`. This preview needs no cloud account, database, environment secrets, or login.

## Real multi-device play: Cloudflare Workers + D1

GitHub Pages serves static files and cannot run the database-backed API. The full app uses Cloudflare Workers and D1 so participants on different phones share the same event, start signal, and rankings.

**Admin access is intentionally open in this template. Anyone who can reach `/admin` or the admin API can view entered names, start a game, or permanently reset all event records.** There is no password or account check. Same-origin write checks prevent cross-origin requests; they are not admin authentication. Use this version for testing or a controlled event, and add authentication before using it where admin access must be restricted.

### Set up your own database

```sh
npm ci
npx wrangler login
npx wrangler d1 create networking-bingo
```

Copy the returned database ID into `d1_databases[0].database_id` in `wrangler.jsonc`. The checked-in all-zero ID is a placeholder, not a connected database.

For local backend development:

```sh
npm run db:local
npm run dev
```

Open `http://127.0.0.1:5173` for participants and `/admin` for the dashboard. Local data is isolated from the deployed database.

For deployment:

```sh
npm run db:remote
npm run deploy
```

Use the Worker URL returned by Wrangler. Open `/admin` to get its participant QR code. You can also connect this repository through Cloudflare Workers Builds; use `npm run build` as the build command and `npx wrangler deploy --config dist/server/wrangler.json` as the deploy command after configuring your D1 database and applying migrations.

No existing site, owner account, cloud database, credentials, or participant records are included in this template.

## Customize the event

- `lib/config.ts`: brand name, logo text, event label, event ID, and nine example bingo prompts.
- `components/brand.tsx`: replace the `LOGO` text with your own logo if desired.
- `lib/i18n.ts`: Korean-to-English interface and question translations. When editing Korean questions, add matching English translations here.
- `app/globals.css`: colors, spacing, and responsive layout.

The nine prompts are generic examples. Adapt them to your audience, event theme, and the conversations you want to encourage. After changing questions, reset the test round so existing board positions do not refer to different questions.

## How the game works

- Each registered participant gets an independently shuffled board, saved by browser session rather than IP address. People sharing Wi-Fi can play separately.
- Guests wait until the admin starts the event.
- Names save automatically on blur or Enter; there is no submit button.
- Your own name and duplicate names within your board are rejected.
- Completing two rows, columns, or diagonals records a finish and locks the board. The backend stores unique finish order in a database transaction.
- Closing the last participant tab hides that person from active lists while preserving their board and original finish rank. Returning in the same browser restores their record.
- Presence heartbeats run every 10 seconds, with a 30-second fallback expiration. Refresh intervals can add a small display delay.
- Reset deletes all online and offline registrations, boards, answers, and rankings. Connected participants return to name registration. The admin must start the new round.
- Browser-only demo timing and storage are simulated locally. They do not prove backend capacity or cross-device synchronization.

## Checks

```sh
npm run check:privacy
npm run typecheck
npm test
npm run build:demo
npm run build
```

With the local backend running and a fresh waiting round:

```sh
mkdir -p outputs
node scripts/qa/reset.mjs
node scripts/qa/concurrency.mjs
node scripts/qa/presence.mjs
```

These write tests refuse non-localhost URLs. They exercise reset and re-registration, 35 concurrent registrations and finishes, save conflicts, start gating, finish ranks, and multi-tab presence. The presence test includes a 31-second expiration check. Local results do not include production mobile network latency.

The privacy check catches common secret formats, local databases, private deployment identifiers, and personal filesystem paths. Review your own changes before publishing; do not add real participant exports, `.env`, `.dev.vars`, local databases, or cloud credentials.

## Rebuild or adapt this app with an AI coding assistant

Copy the following prompt. Keep the brand placeholders until you choose your own branding. Ask the assistant to tailor the questions before building them.

```text
Build a mobile-friendly networking bingo web app for approximately 35 simultaneous participants joining through a QR code.

First ask me about the event’s theme, participants, shared interests, preferred languages, and the kinds of connections I want to encourage. Propose nine natural conversation starters tailored to my answers and show them to me for review. Avoid sensitive personal questions. Do not assume a specific organization, city, or event.

Branding and language:
- Use editable [BRAND NAME] and LOGO text placeholders. Do not use any existing organization’s branding or personal information.
- Use a black and red theme with a clean mobile layout.
- Support Korean and English, including questions, buttons, admin controls, instructions, validation errors, and accessibility labels.
- Select Korean when the browser’s preferred language is Korean; otherwise use English. Provide a manual switch and remember the choice locally.
- Keep brand settings and the nine questions in a central configuration with matching translations.

Provide two deployment modes:
1. A GitHub Pages demo that runs entirely in the browser, stores records locally, and clearly explains that different devices do not share game state. Include a GitHub Actions Pages workflow that works under repository subpaths.
2. A real shared multiplayer app using Cloudflare Workers and D1, or an equivalent backend with persistent storage. Document setup and deployment separately from the static demo.

Registration and gameplay:
- Require a name or nickname at first entry. Prevent duplicate registered names.
- Identify participants with secure browser sessions, not IP addresses.
- Create a 3×3 board with the nine approved prompts, independently shuffled for every participant.
- Restore registration, board layout, and progress on refresh or return using the same browser, unless the game was reset.
- Show a waiting screen until the admin starts; unlock all boards together.
- Let participants enter the name of someone they met in each matching cell.
- Reject their own name and repeated names within a board.
- Save on blur or Enter without a submit button.
- Two completed rows, columns, or diagonals count as a win.
- Record completion automatically on the server, assign unique finish ranks atomically, and lock completed boards.

Admin:
- Provide an /admin dashboard that opens directly without an account or login in this testing template.
- Explain in the README that anyone with access can inspect entries, start the game, and reset records. Do not describe open admin access as secure authentication.
- Include Start Game, participant URL, QR code, current online count, progress, live rankings, and individual board inspection.

Presence:
- Hide participants from active lists and rankings after they close their last tab, rather than showing an away status.
- Preserve records and original finish order on ordinary disconnection.
- Restore them on return in the same browser.
- Use per-tab heartbeats and an expiration fallback for unexpected disconnections.

Reset:
- Require an explicit confirmation dialog explaining permanent deletion.
- Delete all online and offline registrations, names, boards, answers, finish records, rankings, and the start time.
- Return connected participants to an empty name registration form.
- Invalidate old sessions and cached drafts so deleted records cannot reappear.
- Require re-registration for a fresh shuffled board and another admin start.
- Reject stale previous-round requests and handle simultaneous resets only once.

Privacy and delivery:
- Include only generic example content and placeholders.
- Exclude private logos, personal names, emails, existing site URLs and project IDs, credentials, browser state, databases, participant records, and original Git history.
- Add .gitignore rules for secrets, local databases, dependencies, and build outputs.
- Test gameplay, both languages, mobile layout, registration recovery, open admin access, presence, full reset, and re-registration.
- Test the real backend with 35 simultaneous registrations, saves, and completions.
- Provide a README with GitHub Pages demo deployment, real backend deployment, customization instructions, limitations, and this reusable prompt.
```
