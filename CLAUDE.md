# CLAUDE.md

Notes for Claude Code sessions working in this repository.

## What is here

- `tailor/` – **สมุดงานตัดเย็บ**, an order book web app for a grandmother's tailoring shop.
  Users are elderly, so the UI is Thai only, large text (22px+), big buttons, one task per screen.
  - `index.html` – the whole app (plain HTML/CSS/JS, no build step, no framework).
  - `apps-script/Code.gs` – Google Apps Script backend. The owner pastes it into a Google Sheet
    (Extensions → Apps Script) and deploys it as a web app ("Anyone" access, guarded by a shop PIN).
  - `manifest.json`, `icon.svg`, `icon-*.png`, `apple-touch-icon.png` – home-screen install.
    Icons are rendered from `icon.svg` with Playwright (cartoon grandma with glasses).
- `mitrasamphan-ticket-platform (1).html`, `Messenger_creation_*.jpeg` – unrelated files uploaded by the owner.

## How the tailor app works

- Orders live in `localStorage` (`tailor-orders-v1`), so the app works offline.
- Optional sync: settings page stores `{url, pin}` (`tailor-sync`). The app POSTs
  `{pin, upserts, deletes}` as `text/plain` (avoids CORS preflight) and gets all orders back.
  Local edits carry `_dirty` + `updated`; the server keeps the newest `updated`.
- Deleted ids wait in `tailor-deletes-v1` until the server confirms.
- "Share setup link" builds `#/connect?u=<exec url>&p=<pin>` for another phone.
- Statuses: `wait` รอตัด → `sew` กำลังเย็บ → `done` เสร็จแล้ว รอรับ → `got` รับแล้ว.
  The sheet stores the Thai labels; `Code.gs` maps them back.
- Sheet columns are read by position – do not reorder `COLS` / `HEADERS` without a migration.

## Deploy

- GitHub Pages serves branch `claude/hello-hdes2h` from `/ (root)`:
  https://piecepiecehaha-glitch.github.io/Html-/tailor/
- Push to that branch; Pages updates in 1–2 minutes.

## Rules

- Never commit the real shop PIN, the Apps Script `/exec` URL, API keys or customer data.
  `Code.gs` in the repo must keep the placeholder `'เปลี่ยนเป็นรหัสร้าน'`.
- Keep the app dependency-free and readable for an elderly user; test at phone width (Pixel 5)
  with Playwright before pushing.
- The owner talks in Thai; reply in Thai.
