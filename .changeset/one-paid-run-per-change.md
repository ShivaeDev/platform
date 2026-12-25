---
"@shivaedev/create-app": patch
---

### Changed

- After a merge, an app's CI on `main` takes over the reports of the pull request's run when that run passed with exactly the same files, and ends within seconds instead of testing them again. `ci.yml` needs `actions: read` beside `contents: read` under `permissions`; `create-app update` adds it together with the new workflow commit. The upload is now called `coverage-tests-<hash of the tested files>` instead of `coverage-tests`.
