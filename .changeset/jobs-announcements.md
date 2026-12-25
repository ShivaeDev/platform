---
"@shivaedev/jobs": minor
---

### Breaking

- Migrating a database that last ran a release before 0.61.0 no longer switches off the trigger `effect_job_changed`, which announces every job change to nobody. Migrate such a database once with 0.64.0 first.
