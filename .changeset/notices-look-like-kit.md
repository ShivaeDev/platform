---
"@shivaedev/client": minor
"@shivaedev/kit": minor
---

### Breaking

- `@shivaedev/client`: `sessionApp` draws failures, loading and notices with `kit`, so an app needs `@import "@shivaedev/kit/kit.css";` in its CSS. Delete `failure: (h, { message, ...failed }) => Failure(h, message, failed)` and `loading: (h) => Loading(h)`. A `failure` or `loading` that draws something else stays. Without them, a page that loads says "Loading…" in place of "Opening…", and Retry stands beside the `role="alert"` and no longer in it, which a story may look for.
- `@shivaedev/client`: the `notices` of `sessionApp` are gone, with `noticeView.ts`. Delete them and your copy of `noticeCard.ts`. What the class in `place` did goes into your CSS as `.kit-notices`, and what your view looked like as `.kit-notices > .kit-notice`. A notice is a `[role="dialog"]` itself, so CSS that looks for an open dialog asks for `[role="dialog"]:not(.kit-notice)`. `notices.words` is now `failureWords` of `sessionApp`.

### Added

- `@shivaedev/client`: `atSuccess` from `@shivaedev/client/ui/atSuccess.ts`, among the `subscriptions` of the component around your pages, hears each command that says it worked. A light tap of the phone that stood in your view of a notice goes there.
- `@shivaedev/kit`: `.kit-notices` and `.kit-notice` are the corner with the notices and one of them, for your CSS. `data-type` on a notice is `"success"`, `"failure"`, `"news"` or `"newVersion"`, and `--kit-notice-stays` is the time until it goes, while that time runs.

### Changed

- `@shivaedev/client`: an Undo that is refused turns its notice into a failure that stays until it is dismissed, and one that worked replaces its notice with what it says. A refused one goes when a newer command about the same thing succeeds.

### Fixed

- `@shivaedev/client`: a fourth notice no longer leaves the oldest one on the screen with buttons that do nothing.
- `@shivaedev/client`: with a mouse, somebody can select and copy the words of a notice. Before, the notice followed the mouse and closed.
- `@shivaedev/client`: when a notice with a button goes, the focus moves to the next notice or back to where it was.
- `@shivaedev/client`: Enter held down on Dismiss no longer presses what gets the focus after it.
- `@shivaedev/client`: a screen reader says it when a Retry or an Undo fails a second time.
- `@shivaedev/kit`: `Failure` is read out again when another try fails with the same words.
- `@shivaedev/kit`: a `Button` keeps an `aria-disabled` that the page sets on it.
