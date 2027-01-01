---
"@shivaedev/admin": patch
"@shivaedev/client": minor
"@shivaedev/kit": patch
"@shivaedev/react": patch
---

### Added

- `@shivaedev/client`: `now` and `nowInSeconds` from `ui/now.ts` are the time among the `queries` of a page or a part, and move on while it is open. An app deletes the atom that it wrote for this.

### Breaking

- `@shivaedev/client`: `AtComputer` from `ui/AtComputer.ts` takes the place of `atComputer` from `ui/atComputer.ts`. A shell that had it among its `subscriptions` writes `reads: { computer: AtComputer }`, takes `computer` from `h.reads` and drops the message and the model for it. A page or a part writes `queries: () => ({ computer: AtComputer.atom })`.

### Changed

- `@shivaedev/admin`, `@shivaedev/react`: the `computer:` variant of Tailwind comes with the colors of `admin`, so an app without `react` has it too. An app on `@shivaedev/build` that declares it itself deletes that line.

### Fixed

- `@shivaedev/kit`: a `Stack` in a dialog or a card no longer grows wider than it when something in the stack scrolls sideways.
