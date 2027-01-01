---
"@shivaedev/admin": patch
"@shivaedev/client": minor
"@shivaedev/kit": patch
"@shivaedev/react": patch
---

### Added

- `@shivaedev/client`: `now` and `everySecond` from `ui/now.ts` are the time among the `queries` of a page or a part, and move on while it is open. An app deletes the atom that it wrote for this.
- `@shivaedev/client`: `queries` of a page or a part takes what a component names in `reads`, such as `AtComputer` or `Theme`.

### Breaking

- `@shivaedev/client`: `AtComputer` from `ui/AtComputer.ts` takes the place of `atComputer` from `ui/atComputer.ts`. A shell that had it among its `subscriptions` writes `reads: { computer: AtComputer }`, takes `computer` from `h.reads` and drops the message and the model for it. A page or a part writes `queries: () => ({ computer: AtComputer })`.

### Changed

- `@shivaedev/admin`, `@shivaedev/react`: the `computer:` variant of Tailwind comes with the colors of `admin`, so an app without `react` has it too. An app on `@shivaedev/build` that declares it itself deletes that line.
- `@shivaedev/client`: `set` takes any command of Effect UI that needs nobody signed in, so `HtmlCommand.Focus.make({ ref })` needs no `Command.asNoop`.

### Fixed

- `@shivaedev/client`: a part with something in `queries` that is no query says so in the first line of the error, as a page does.
- `@shivaedev/kit`: a `Stack` in a dialog or a card no longer grows wider than it when something in the stack scrolls sideways.
