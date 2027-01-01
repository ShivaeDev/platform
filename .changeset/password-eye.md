---
"@shivaedev/chat": patch
"@shivaedev/form": minor
"@shivaedev/kit": minor
"@shivaedev/test-kits": patch
---

### Added

- `@shivaedev/form`: Every `Schema.Redacted` field has an eye at its end that shows what was typed, and hides it again once it is sent. Delete an eye of your own.

### Changed

- `@shivaedev/chat`: Notices leave room for the composer only on a computer, because a phone has them at the top.
- `@shivaedev/kit`: A main button under the mouse gets darker on a light page and lighter on a dark one, so its words stay readable. A nearly black or nearly white one goes the other way, as before.
- `@shivaedev/test-kits`: `unreadableColors` checks that new color of a main button, so white words on a green such as `#0f766e` pass. Dark words on a middling color may now be refused in light mode, and white words in dark mode.
- `@shivaedev/test-kits`: `unreadableColors` no longer checks words on a tint of `--input` in light mode, where no control draws one, so `--input` may be dark enough for an edge that everybody sees.

### Breaking

- `@shivaedev/kit`: On a screen narrower than 40rem notices stand at the top, below the header, and at the edge while a dialog is open. If your CSS moves `.kit-notices`, set both ends, `inset-block: auto 5rem` instead of `inset-block-end: 5rem`, or it stretches over the page. If your header has two rows on a phone, set `inset-block: calc(var(--safe-top) + 7rem) auto` there.
