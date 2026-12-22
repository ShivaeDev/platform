---
"@shivaedev/skills": patch
---

### Fixed

- After a merge conflict in `.shivaedev-skills.json`, doing what the error says is enough: delete the manifest and the shared folders beside it, then sync. The Claude links that this leaves behind no longer stop the next sync.
