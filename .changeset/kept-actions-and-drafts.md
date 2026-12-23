---
"@shivaedev/form": patch
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/form`: after a new entry is saved, its values no longer come back in the empty form when the person writes in another field while the save runs. A second save could then store the same entry again.
- `@shivaedev/react`: an action of a notice, such as Undo, runs to its answer. Before, it was stopped without a word when the time of the notice ended or when the person dismissed the notice. The notice now stays while its action runs, and its `expiresIn` starts again with the answer. Signing out still stops the action.
