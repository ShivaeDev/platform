---
"@shivaedev/local-postgres": patch
---

### Changed

- A PostgreSQL container that setup creates allows 500 connections from its first start, so the first setup on a machine no longer restarts it. An existing container is raised as before.
