# Networking Bingo Template

[한국어](#한국어) · [English](#english)

## 한국어

**LOGO**와 **BRAND NAME** 플레이스홀더를 사용하는 검정·레드 테마의 모바일 3×3 네트워킹 빙고 앱입니다. 브라우저의 기본 언어가 한국어이면 한국어, 그 외에는 영어로 표시합니다. 화면 상단에서 언어를 직접 바꿀 수 있으며, 선택한 언어는 기기에 저장됩니다.

### GitHub Pages 데모 배포

GitHub Pages 버전은 **브라우저 안에서 동작하는 체험용 데모**입니다. 이름 등록, 로그인 없는 관리자 입장, 게임 시작, 이름 입력, 2줄 완성, 순위와 빙고판 확인, 전체 리셋을 체험할 수 있습니다.

**데모 기록은 각자 브라우저에만 저장됩니다. 서로 다른 기기와 브라우저는 참가자·게임 상태·순위를 공유하지 않습니다.** 데모의 QR 코드를 다른 기기로 스캔하면 그 기기에서 별도의 데모가 열립니다. 여러 사람이 같은 게임에 참여하려면 아래의 Cloudflare 서버 버전을 배포해야 합니다.

1. 이 폴더의 내용을 GitHub 저장소에 올립니다. `package.json`과 `.github` 폴더가 저장소 최상위에 있어야 합니다.
2. 기본 브랜치를 `main`으로 사용하거나 `.github/workflows/pages.yml`의 브랜치 이름을 수정합니다.
3. **Settings → Pages → Build and deployment → Source → GitHub Actions**를 선택합니다.
4. `main`에 푸시하거나 **Actions → Deploy bilingual demo to GitHub Pages → Run workflow**를 실행합니다.
5. 배포가 완료되면 표시되는 URL을 엽니다. 저장소 이름에 따른 하위 경로도 지원하므로 계정명이나 저장소 이름을 코드에 넣을 필요가 없습니다.

Pages를 활성화하기 전에 워크플로가 실행됐다면, 활성화한 뒤 다시 실행해 주세요.

### 데모 사용 방법

1. 참가자 화면에서 가상의 이름을 등록합니다.
2. **관리자 / Admin**을 누르면 새 탭에 관리자 화면이 열립니다. **게임 시작 / Start game**을 누릅니다. 접속자로 표시되려면 참가자 탭을 열어 두세요.
3. 참가자 탭으로 돌아가 첫 두 행의 여섯 칸에 서로 다른 가상의 이름을 입력합니다. 입력 후 잠시 기다리면 자동 저장됩니다. 칸 밖을 누르거나 Enter를 눌러도 저장됩니다.
4. 가로·세로·대각선 중 2줄을 완성하면 완료 순위가 자동 기록되고 빙고판이 잠깁니다.
5. 관리자 탭에서 진행 상황·순위·빙고판을 확인하거나 게임을 리셋할 수 있습니다. 리셋하면 참가자 등록도 삭제되므로 이름을 다시 등록해야 합니다.
6. 화면 위의 **한국어 / English**로 언어를 바꾸면 안내·버튼·예시 질문이 함께 바뀌며 입력 중인 내용은 유지됩니다.

관리자 화면에서 참가 화면으로 돌아가려면 상단의 **참가 화면 / Participant view** 또는 **LOGO**를 누르세요. 데모에서는 가상의 이름을 사용해 주세요. 기록은 게임을 리셋하거나 해당 사이트의 브라우저 저장소를 지울 때까지 기기에 남습니다.

### 로컬에서 데모 실행

Node.js 22.13 이상이 필요합니다.

```sh
npm ci
npm run build:demo
npm run preview:demo
```

`http://127.0.0.1:4173`을 엽니다. 이 데모는 클라우드 계정·데이터베이스·환경 비밀 값·로그인 없이 실행할 수 있습니다.

### 여러 기기에서 함께 플레이: Cloudflare Workers + D1

GitHub Pages는 정적 파일을 제공하므로 서버와 데이터베이스 API를 실행할 수 없습니다. 실제 다인 플레이 버전은 Cloudflare Workers와 D1을 사용해 서로 다른 휴대폰에서도 같은 행사·시작 신호·순위를 공유합니다.

**이 템플릿의 관리자 화면은 요청에 따라 로그인 없이 열리도록 되어 있습니다. `/admin`이나 관리자 API에 접근할 수 있는 누구나 입력한 이름을 조회하고, 게임을 시작하거나, 모든 기록을 영구 삭제할 수 있습니다.** 비밀번호나 계정 검사는 없습니다. 같은 출처의 요청만 허용하는 검사는 관리자 인증을 대신하지 않습니다. 테스트나 통제된 행사에서 사용하고, 관리자 접근을 제한해야 하는 환경에서는 인증을 추가해 주세요.

#### 내 데이터베이스 만들기

```sh
npm ci
npx wrangler login
npx wrangler d1 create networking-bingo
```

반환된 데이터베이스 ID를 `wrangler.jsonc`의 `d1_databases[0].database_id`에 넣습니다. 코드에 포함된 모든 자릿수가 0인 ID는 플레이스홀더이며 실제 DB에 연결되지 않습니다.

로컬 서버 개발:

```sh
npm run db:local
npm run dev
```

참가자 화면은 `http://127.0.0.1:5173`, 관리자 화면은 `/admin`입니다. 로컬 데이터와 배포된 DB는 분리됩니다.

실제 서버 배포:

```sh
npm run db:remote
npm run deploy
```

Wrangler가 반환하는 Worker URL로 접속합니다. `/admin`에서 참가자 QR 코드를 확인할 수 있습니다. Cloudflare Workers Builds에 저장소를 연결할 수도 있습니다. D1 설정과 마이그레이션 적용 후 빌드 명령은 `npm run build`, 배포 명령은 `npx wrangler deploy --config dist/server/wrangler.json`으로 설정합니다.

이 템플릿에는 기존 사이트 연결·소유자 계정·실제 클라우드 DB·인증 정보·참가자 기록이 포함되어 있지 않습니다.

### 행사에 맞게 수정하기

- `lib/config.ts`: 브랜드 이름, 로고 글자, 행사 표시 이름, 행사 ID, 예시 질문 9개.
- `components/brand.tsx`: 필요하면 `LOGO` 글자를 직접 준비한 로고로 교체.
- `lib/i18n.ts`: 화면과 질문의 영어 번역. 한국어 질문을 수정하면 대응하는 영어 번역도 추가.
- `app/globals.css`: 색상, 간격, 반응형 레이아웃.

질문 9개는 일반적인 예시입니다. 참가자 특성·행사 주제·나누고 싶은 대화에 맞게 바꿔 주세요. 질문을 바꾼 뒤에는 테스트 게임을 리셋해 기존 판의 질문 위치가 다른 질문을 가리키지 않도록 해 주세요.

### 게임 동작

- 참가자마다 독립적으로 섞은 빙고판을 제공합니다. IP가 아닌 브라우저 세션으로 저장하므로 같은 와이파이에서도 각자 플레이할 수 있습니다.
- 관리자가 시작하기 전에는 대기 화면을 보여 줍니다.
- 입력 후 잠시 기다리면 자동 저장하며 제출 버튼은 없습니다. 한글 조합 중에는 저장을 기다립니다. 칸 밖을 누르거나 Enter를 눌러도 저장됩니다.
- 본인 이름과 한 판 안에서 중복된 이름은 사용할 수 없습니다.
- 가로·세로·대각선 중 2줄을 완성하면 완료를 기록하고 판을 잠급니다. 서버 버전은 DB 트랜잭션으로 중복 없는 완료 순서를 기록합니다.
- 마지막 참가자 탭을 닫으면 접속자 목록에서 숨기고, 판과 원래 완료 순위는 보관합니다. 같은 브라우저로 돌아오면 기록이 복구됩니다.
- 접속 신호는 10초마다 보내며, 종료 신호를 받지 못하면 30초 후 만료합니다. 화면 갱신 간격에 따라 표시가 조금 늦어질 수 있습니다.
- 리셋은 접속 중인 사람과 나간 사람의 등록·빙고판·입력·순위를 모두 삭제합니다. 접속 중인 사람은 이름 등록 화면으로 돌아가며, 새 게임도 관리자가 시작해야 합니다.
- 브라우저 데모의 시간과 저장은 로컬에서 모의 처리합니다. 데모만으로 서버 용량이나 기기 간 동기화를 검증할 수는 없습니다.

### 검증

```sh
npm run check:privacy
npm run typecheck
npm test
npm run build:demo
npm run build
```

로컬 서버가 실행 중이고 새 라운드가 시작 대기 상태일 때:

```sh
mkdir -p outputs
node scripts/qa/reset.mjs
node scripts/qa/concurrency.mjs
node scripts/qa/presence.mjs
```

데이터를 쓰는 테스트는 로컬 주소에서만 실행됩니다. 리셋과 재등록, 35명 동시 등록·완료, 저장 충돌, 시작 전 입력 차단, 완료 순위, 다중 탭 접속 상태를 검증합니다. 접속 상태 테스트에는 31초 만료 확인이 포함됩니다. 로컬 결과에는 실제 모바일 네트워크 지연이 반영되지 않습니다.

개인정보 검사는 일반적인 비밀 키 형식, 로컬 DB, 기존 배포 식별자, 개인 파일 경로 등을 찾습니다. 수정한 파일은 공개 전에 직접 검토하고 실제 참가자 내보내기 파일·`.env`·`.dev.vars`·로컬 DB·클라우드 인증 정보는 올리지 마세요.

### AI로 다시 만들거나 내 행사에 맞게 바꾸는 한국어 프롬프트

아래 프롬프트를 복사해 사용하세요. 브랜드를 정하기 전까지 플레이스홀더를 유지하고, 질문은 먼저 행사에 맞게 제안받으세요. 같은 내용의 영어 프롬프트는 아래 English 안내에 있습니다.

```text
약 35명이 QR 코드로 동시에 접속해 사용할 수 있는 모바일 네트워킹 빙고 웹앱을 만들어 줘.

질문부터 만들지 말고, 먼저 행사 주제, 참가자 특성, 공통 관심사, 사용할 언어, 유도하고 싶은 대화를 물어봐 줘. 답변을 바탕으로 자연스러운 대화 시작 질문 9개를 제안하고 검토받아 줘. 민감한 개인정보 질문은 피하고 특정 단체·도시·행사를 임의로 가정하지 마.

브랜드와 언어:
- 수정 가능한 [BRAND NAME]과 LOGO 글자 플레이스홀더를 사용해 줘. 기존 단체의 브랜드나 개인정보는 사용하지 마.
- 검정·레드 테마로 모바일에서 쓰기 편하고 깔끔하게 만들어 줘.
- 질문, 버튼, 관리자 기능, 설명, 입력 오류, 접근성 레이블까지 한국어와 영어를 지원해 줘.
- 브라우저 기본 언어가 한국어이면 한국어, 그 외에는 영어로 표시하고 수동 전환과 선택 저장도 지원해 줘.
- 브랜드 설정과 질문 9개는 한곳에서 수정하고 대응하는 번역을 관리할 수 있게 해 줘.

두 가지 배포 방식을 제공해 줘:
1. 브라우저 안에서만 실행하고 기록을 로컬에 저장하는 GitHub Pages 데모. 서로 다른 기기의 게임 상태는 공유되지 않는다고 분명히 표시하고 저장소 하위 경로에서도 동작하는 GitHub Actions 배포 설정을 포함해 줘.
2. Cloudflare Workers + D1 또는 동등한 영구 저장 서버를 사용하는 실제 다인 플레이 앱. 정적 데모와 구분해 설정·배포 방법을 설명해 줘.

등록과 게임:
- 처음 들어오면 이름이나 별명을 등록하고 중복 등록 이름은 막아 줘.
- IP 대신 안전한 브라우저 세션으로 참가자를 구분해 줘.
- 승인받은 질문 9개로 3×3 판을 만들고 참가자마다 독립적으로 섞어 줘.
- 리셋 전에는 같은 브라우저로 새로고침하거나 돌아와도 등록·배치·진행을 복구해 줘.
- 관리자 시작 전에는 대기하고 시작하면 모든 판을 함께 열어 줘.
- 각 질문에 맞는 사람을 만나 이름을 직접 입력하게 해 줘.
- 자기 이름과 한 판 안에서 반복되는 이름은 막아 줘.
- 제출 버튼 없이 입력 후 잠시 기다리면 자동 저장해 줘. 한글 조합 중에는 기다리고 칸 밖을 누르거나 Enter를 눌러도 저장해 줘.
- 가로·세로·대각선 중 2줄을 완성하면 완료로 처리해 줘.
- 서버가 완료를 자동 기록하고 중복 없는 완료 순위를 원자적으로 부여한 뒤 판을 잠가 줘.

관리자:
- 이 테스트용 템플릿의 /admin은 계정이나 로그인 없이 바로 열리게 해 줘.
- 누구나 기록 조회·게임 시작·전체 리셋을 할 수 있다고 README에 설명하고 이를 안전한 관리자 인증이라고 표현하지 마.
- 게임 시작, 참가자 URL, QR 코드, 현재 접속자 수, 진행 상황, 실시간 순위, 개별 빙고판 조회를 제공해 줘.

접속 상태:
- 마지막 참가자 탭을 닫으면 자리 비움으로 표시하지 말고 접속자 목록과 순위에서 숨겨 줘.
- 일반적인 접속 종료 때는 기록과 원래 완료 순위를 보관해 줘.
- 같은 브라우저로 돌아오면 복구해 줘.
- 탭별 접속 신호와 만료 시간을 사용해 비정상 종료도 처리해 줘.

리셋:
- 영구 삭제 내용을 설명하는 확인창을 거쳐 실행해 줘.
- 접속 중·오프라인 참가자의 등록, 이름, 판, 입력, 완료 기록, 순위, 시작 시간을 모두 삭제해 줘.
- 접속 중인 사람도 빈 이름 등록 화면으로 돌아가게 해 줘.
- 기존 세션과 임시 저장으로 지운 기록이 복구되지 않게 해 줘.
- 다시 이름을 등록하면 새 판을 주고 관리자가 새 라운드를 시작하게 해 줘.
- 이전 라운드의 늦은 요청을 거부하고 동시 리셋은 한 번만 적용해 줘.

개인정보와 결과물:
- 일반적인 예시와 플레이스홀더만 포함해 줘.
- 비공개 로고, 개인 이름·이메일, 기존 사이트 주소·프로젝트 ID, 인증 정보, 브라우저 상태, DB, 참가자 기록, 기존 Git 이력은 제외해 줘.
- 비밀 값, 로컬 DB, 의존성, 빌드 결과물은 .gitignore로 제외해 줘.
- 게임, 두 언어, 모바일 화면, 등록 복구, 로그인 없는 관리자, 접속 상태, 전체 리셋과 재등록을 검증해 줘.
- 실제 서버는 35명 동시 등록·저장·완료를 테스트해 줘.
- GitHub Pages 데모 배포, 실제 서버 배포, 수정 방법, 한계, 이 재사용 프롬프트를 담은 README를 작성해 줘.
```

[맨 위로](#networking-bingo-template)

---

## English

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
- Return to your participant tab and enter six different fictional names in the first two rows. Entries save after a short pause, or when you leave a field or press Enter.
- Two completed rows, columns, or diagonals record a finish automatically and lock the board.
- Open Admin to inspect progress and rankings, or reset the game. Reset deletes registrations and requires a new name registration.
- You can also keep participant and admin views open in separate tabs of the same browser.
- Change **한국어 / English** at the top to test both languages. The interface and example bingo questions change together without clearing your entries.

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
- Names save automatically after a short typing pause, on blur, or on Enter; there is no submit button. Saving waits until Korean text composition finishes.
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
- Save after a short typing pause, on blur, or on Enter without a submit button. Wait until text composition finishes.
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
