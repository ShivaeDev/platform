---
"@shivaedev/create-app": minor
---

### Breaking

- `@shivaedev/create-app`: The CI workflow of a generated app now calls Platform's `app-ci.yml`, at the commit of the release that the app was made or updated with. Its check is called `ci / CI` instead of `CI`, so a branch rule that requires `CI` must name `ci / CI` in the same step in which you merge the new `ci.yml`. An app on another runner sets `runner`; every other setting is the same for all apps. The Actions settings of the app's repository must allow reusable workflows from public repositories.
