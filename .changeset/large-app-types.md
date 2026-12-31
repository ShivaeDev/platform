---
"@shivaedev/server": patch
---

### Fixed

- Type-check apps with many modules again. Since 0.84.0 the compiler gave up on the host of an app with about 80 operations or more (TS2589), and every story of that app then saw `any`.
