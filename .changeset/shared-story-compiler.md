---
"@shivaedev/quality": patch
---

### Changed

- Run rule stories faster: the stories of a test worker share one TypeScript compiler, which still reads each changed file again.
