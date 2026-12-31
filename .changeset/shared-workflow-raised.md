---
"@shivaedev/create-app": patch
---

### Fixed

- `update` also raises Platform's CI workflow in an app without `.create-app.json`. Such an app kept the commit it once started with, so it never got the faster CI.
