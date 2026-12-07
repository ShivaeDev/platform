---
"@shivaedev/deploy": minor
---

### Breaking

- The `railway` peer moves from 3.19.1 to 3.20.1. Install `railway@3.20.1`. The `railway/iac` builders that `@shivaedev/deploy` uses are unchanged. Application code that runs sandbox commands through `railway`'s `Sandbox.exec` now reuses one exec WebSocket per sandbox by default; pass `execSocketPool: false` to open one per command as before.
