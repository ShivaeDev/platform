---
"@shivaedev/create-app": patch
"@shivaedev/test-story": patch
---

### Changed

- `@shivaedev/test-story`: a readout that fails inside `outcomes` is one wrong row with its error, and the other wrong rows are still listed. Before, the story stopped at the first readout that failed. `outcomes` itself no longer fails with the error of a readout.

### Fixed

- `@shivaedev/create-app`: `notices()` in the screen verbs of a new app also reads the notice of a success, which has the role `status`.
