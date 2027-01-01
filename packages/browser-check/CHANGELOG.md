# Changelog

## 0.12.3 - 2027-01-01

### Changed

- `browser-check` waits up to eight seconds for an app that is still starting, so you can run it right after `pnpm dev` without a pause.

## 0.12.2 - 2027-01-01

### Changed

- Update `@shivaedev/environment` from 0.5.0 to 0.6.0.

## 0.12.1 - 2027-01-01

### Fixed

- A picture waits until the app has replaced the outline of its first paint and every "Loading…", so a slow start no longer gives pictures of an empty page.

## 0.12.0 - 2027-01-01

### Added

- Looks at the address in `PUBLIC_URL` of `.env.local`, so a moved app needs no `--url`.

## 0.11.3 - 2027-01-01

### Fixed

- A mistyped `--url`, `--page` or `--size` no longer deletes the pictures of the run before.
- What went wrong is told without `Error:` or `BrowserCheckError:` in front.

## 0.11.2 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.11.1 - 2026-12-28

### Changed

- Align published dependency requirements with the workspace.

## 0.11.0 - 2026-12-25

### Added

- The check prints every error that a page's scripts threw, with the page and its size, such as `http://127.0.0.1:5173/account (phone) threw: …`. An empty picture no longer sends you to the browser's console.

### Changed

- `BrowserPage.uncaughtErrors` gives the errors since it was last read.

### Fixed

- A page without the text of `--text` fails with the page and the text it does not show, instead of `Timeout 5000ms exceeded`.

## 0.10.1 - 2026-12-25

### Changed

- `browser-check` says "Start it first" when the app does not answer, instead of printing the refused connection.

## 0.10.0 - 2026-12-25

### Added

- `browser-check` photographs every page as a phone and as a computer, in the dark theme, and a long page on the phone also scrolled to its end. `--size 1920x700` looks at one other window, `--light` at the light theme. An app can delete its own screenshot script.
- `browser-check --against <folder>` compares the pictures with those of an earlier run, says how much of each one differs, and marks the changed places in a picture.

### Breaking

- `browser-check` signs in with `--as person@example.com` instead of `BROWSER_CHECK_EMAIL`. The password still comes from `BROWSER_CHECK_PASSWORD`; without it, the command uses the password of the starter's demo people.
- The files in `.browser-check` are named after what they show, such as `notes-ada-phone.png`, instead of `1.png`.
- `session.newPage` is a function, and `page.screenshot` is gone: `page.wholePage` and `page.window` give the picture itself.

## 0.9.0 - 2026-12-22

### Breaking

- `page.watchSocket` and `BrowserSocket` are gone. To check that a page shows a change made elsewhere, make the change and use `page.checkText`.

## 0.8.7 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.8.6 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.8.5 - 2026-12-22

### Changed

- A failure of `browser-check` ends with the message of each cause.

## 0.8.4 - 2026-12-08

### Changed

- `@shivaedev/browser-check` runs on Playwright 1.65.2.

## 0.8.3 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.3.0 to 0.4.0.

## 0.8.2 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.2.0 to 0.3.0.

## 0.8.1 - 2026-12-08

### Changed

- starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.

## 0.8.0 - 2026-12-07

### Added

- `BrowserPage.uncaughtErrors` lists, in order, the message of every error the page's scripts threw and nothing caught since the page opened. A check can fail on a page that throws while it still renders, such as a hydration mismatch. An error a script only logs is not on the list.

## 0.7.5 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.7.4 - 2026-11-21

### Changed

- Align published dependency requirements with the workspace.

## 0.7.3 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.7.2 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.7.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.7.0 - 2026-11-06

### Added

- Observe a page's live socket with scoped `watchSocket` and buffered `nextMessage` waits, so local checks can await the first query result and later server pushes without sleeps or polling.

### Breaking

- Custom `BrowserPage` implementations must add `watchSocket(url)`, returning a scoped observer with a `nextMessage` Effect. The provided Playwright adapter implements it.

## 0.6.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.5.0 - 2026-11-05

### Breaking

- Removes `BrowserLocator`, `BrowserSocket` and the `BrowserPage` methods `click`, `fill`, `waitFor`, `socket` and `navigationCount`. Use `BrowserPage.visit`, `checkText` and `screenshot` for local page checks, and application stories for behavior. Consumers that need arbitrary browser interactions or WebSocket inspection can use Playwright directly.

## 0.4.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.4.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.3.0 - 2026-11-03

### Added

- Exports the generic `Browser`, `BrowserPage`, `BrowserSocket` and `BrowserCheckError` modules and the Playwright Layer at `adapters/playwright.ts` for application-owned Effect scenarios.

### Breaking

- Removes `browser-check --live-notes`. Run `pnpm browser-check:live-notes` in the starter or an app generated from the new template, with `BROWSER_CHECK_EMAIL` and `BROWSER_CHECK_PASSWORD` set. Copy the starter's notes scenario into existing apps that need the same check; the shared CLI now handles only generic page, text and screenshot checks.
- Programmatic browser consumers now provide the `playwright` Layer from `@shivaedev/browser-check/adapters/playwright.ts` instead of `Browser.layer`. Replace `session.visit`, `session.checkText` and `session.screenshot` with operations on `yield* session.newPage`. Replace `session.checkLiveNotes` and `CheckOptions.liveNotes` with the starter-owned `liveNotes` scenario. The adapter’s `playwright` export is now a Layer: use it directly instead of `Layer.effect(Browser, playwright)`. The former `adapters/liveNotes.ts` scenario and `adapters/rpcFrames.ts` predicates (`rpcHint` and `rpcListRequest`) live in the starter’s `tooling/notes/browser-check` folder.

## 0.2.3 - 2026-11-02

### Fixed

- Launch the cached Chromium executable checked for readiness, including when the separate headless shell is absent.
- Clear previous screenshots before each check so shorter and failed runs leave only their own captures.
- Skip hidden text matches when checking for visible text, while still failing when all matches are hidden.
- Reject invalid base and page URLs with a browser-check diagnostic before installing or opening Chromium.
- Failed or interrupted live-notes checks handle pending WebSocket waits without unhandled rejections. Live verification requires RPC hint chunks and a `notes.list` request instead of matching words in unrelated frames.

## 0.2.2 - 2026-11-01

### Fixed

- Report production imports of the `@effect/platform-node` barrel with module subpaths that avoid loading optional integrations such as redis.
- Recognize native Effect `catchTags` record keys regardless of the handler body while retaining diagnostics for actual nested component and hook factories.
- Keep a constant's matching filename valid when the constant becomes private.
- Name each conflicting fix and format pass's file and line/column range when `quality fix` cannot settle.
- Use Node platform module subpaths in package runtimes and commands instead of loading the barrel.

## 0.2.1 - 2026-10-31

### Fixed

- Include `CHANGELOG.md` in published package contents so release notes are available in `node_modules`.
- Release checks reject published package `files` lists that omit `CHANGELOG.md`, naming the package and how to include it.

## 0.2.0 - 2026-10-30

### Added

- Opt-in `--live-notes` smoke check for the running starter: verify a second tab receives a socket hint and rereads a created note without navigation, then loses its live socket and private notes after sign-out in the first tab. Use an existing disposable user through `BROWSER_CHECK_EMAIL` and `BROWSER_CHECK_PASSWORD`.

## 0.1.0 - 2026-10-30

### Added

- Inspect running apps locally with browser-check screenshots, test-user sign-in and smoke checks, installing Chromium only when the command runs.
- Give generated apps an opt-in browser-check script and ignored screenshot folder, outside app CI and ready checks.
