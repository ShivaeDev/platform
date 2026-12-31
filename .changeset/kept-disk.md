---
"@shivaedev/create-app": patch
---

### Fixed

- `create-app update` keeps the name of your database's volume in `.railway/project.ts`. Since 0.67.3 an app made before then got a new name, and applying that gives the database a new, empty disk. If you updated since, compare the name with `railway config pull --json` before you apply.
