---
"@shivaedev/create-app": patch
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/quality`: `quality fix` without paths lints after it has fixed, prints what is left and exits 1 if anything is. A script that should only format calls `quality fix .`.

### Changed

- `@shivaedev/create-app`: A new app's instructions say that `pnpm format` also names the findings it cannot repair.
- `@shivaedev/quality`: When `quality ci` fails, the output of the failed steps comes last, below the output of the steps that passed.
