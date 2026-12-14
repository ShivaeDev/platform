---
"@shivaedev/react": minor
---

### Breaking

- An error that the `shell`, `notices` or `loadFailure` component throws while it renders under `SessionApp` or `sessionRouter` no longer reaches a React error boundary around the app. The failure screen shows in place of the whole app, without the shell, and the crash is reported to `POST /_platform/errors` once, and again when it fails again after Retry. Retry, Back and Forward render the app again. When `loadFailure` itself throws, the default failure screen shows in its place. Migration: delete the boundary around `SessionApp`, with its reset, reload and reporting code.
- `FailureMessage` from `client/QueryView.ts` no longer takes a `heading`. Migration: render the heading beside it.

### Changed

- The default `loadFailure` screen is centred in the page area, with Retry as a full-size button in the app's `--primary` and `--primary-foreground` theme colours, or outlined in the page's text colour without them. The default not-found screen is centred the same way. Neither needs a stylesheet set-up, and their words are unchanged. An app that passed `loadFailure` only to style the default screen can delete it.

### Fixed

- A page that crashes while the app's own `loadFailure` component throws too is now reported, as is the `loadFailure` error.
