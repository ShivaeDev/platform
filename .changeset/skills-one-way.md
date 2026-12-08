---
"@shivaedev/skills": minor
---

### Breaking

- `@shivaedev/skills`: the package no longer ships `templates/sync-skills.yml`. A repository runs `shivaedev-skills check` in CI and commits `shivaedev-skills sync` locally; one that copied the template deletes `.github/workflows/sync-skills.yml`.
