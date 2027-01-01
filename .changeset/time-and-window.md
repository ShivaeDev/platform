---
"@shivaedev/admin": patch
"@shivaedev/client": minor
"@shivaedev/kit": patch
"@shivaedev/quality": patch
"@shivaedev/react": patch
---

### Added

- `@shivaedev/client`: `now` and `everySecond` from `ui/now.ts` are the time among the `queries` of a page or a part, and move on while it is open. An app deletes the atom that it wrote for this.
- `@shivaedev/client`: `queries` of a page or a part takes what `UiAtom.share` made, such as `AtComputer`, `Opening` or `Theme`.

### Breaking

- `@shivaedev/client`: `AtComputer` from `ui/AtComputer.ts` takes the place of `atComputer` from `ui/atComputer.ts`. A shell that had it among its `subscriptions` writes `reads: { computer: AtComputer }`, takes `computer` from `h.reads` and drops the message and the model for it. A page or a part writes `queries: () => ({ computer: AtComputer })`.

### Changed

- `@shivaedev/admin`: its `tailwind.css` brings the `computer:` variant, so an app without `react` has it too. An app on `@shivaedev/build` that declares the variant itself deletes that line.
- `@shivaedev/react`: its `tailwind.css` leaves the `computer:` variant to the one of `admin`. Whoever imports it by hand imports both.
- `@shivaedev/client`: `set` takes any command of Effect UI that needs nobody signed in, so `HtmlCommand.Focus.make({ ref })` needs no `Command.asNoop`.
- `@shivaedev/quality`: the finding for `Date.now()` and `new Date()` also names `now`, which a view asks for in its `queries`.

### Fixed

- `@shivaedev/client`: a part with something in `queries` that is no query says so in the first line of the error, as a page does.
- `@shivaedev/kit`: a `Stack` in a dialog or a card no longer grows wider than it when something in the stack scrolls sideways.
