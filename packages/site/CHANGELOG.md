# Changelog

## 0.3.0 - 2026-12-24

### Breaking

- `AppFrame` and its styles are gone. An app uses the window of a computer itself: put its menu at the left and its content beside it with the `computer:` classes, or `useComputer()`, of `@shivaedev/react`. Then remove `<AppFrame />` and what kept clear of it.

## 0.2.0 - 2026-12-24

### Added

- `Scene` fills the width of a landing page with one picture under a short title, and says in `data-scene` when it comes into view, so its animation starts there.

### Breaking

- `Opening` no longer takes `text`. Remove it and let the title and the picture say it.
- `Points`, `Point` and `Closing` are gone. Show each point as a `Scene`, and write a last call to action as an element of your own.

## 0.1.0 - 2026-12-23

### Added

- The pieces of a landing page that uses the width of a computer: `SiteHeader`, `Opening`, `Points`, `Closing` and `SiteFooter` from `@shivaedev/site/landing.ts`, with the layout in `@shivaedev/site/site.css`. A utility class of your own always wins, so the page on a phone can stay as it is.
- `AppFrame` from `@shivaedev/site/AppFrame.ts` shows a signed-in phone app at phone size in a wide window with a mouse. Phones, tablets and the installed phone app show no frame.
