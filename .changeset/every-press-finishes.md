---
"@shivaedev/react": minor
---

### Breaking

- `useAction` has no `concurrent` option any more, because every press now runs to its answer. Delete `concurrent: true`. Where a second press must not count, or must not overtake the first, such as a control that saves its whole state at each change, disable the control while the action is `pending`.

### Fixed

- Someone who presses several buttons of one `useAction` quickly, such as ticking three entries of a list while the connection is away, gets all of them saved. Only the last one was, without a word.
- When one of several presses fails, its notice stays when another one that was already running succeeds.
