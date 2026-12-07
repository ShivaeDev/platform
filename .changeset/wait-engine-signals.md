---
"@shivaedev/quality": patch
---

### Fixed

- `tests/wait-on-events` counts Effect's `Fiber.join` and test-story's `untilTimer` as event consumption, so a kit verb that loops or repeats while it joins a fiber or waits for a watched timer is no longer reported as polling.
