---
"@shivaedev/jobs": minor
---

### Added

- A schedule whose time passed while no process of the app was running, or while the database was away, now runs once afterwards. Before, that run was lost, and a weekly schedule stayed out for a week. After a longer break, `pnpm dev` therefore starts the schedules it missed.
