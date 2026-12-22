---
"@shivaedev/heavy-lock": patch
---

### Changed

- When a draft file cannot be removed after the lock was taken, acquisition still fails, and the lock is freed when the process ends instead of at once.
