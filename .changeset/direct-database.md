---
"@shivaedev/create-app": patch
---

### Changed

- `@shivaedev/create-app`: An app's CI starts PostgreSQL on the machine's own network. As a service of the job, its port passed every statement through one more process, which made the tests about a sixth slower.
