---
"@shivaedev/test-story": patch
---

### Changed

- When a screen does not settle in time, the failure names what it was still waiting for, as in `Still busy: transport`. The names are those of the driver's `pending`, `activity` and `transport`. `Still busy: nothing` means that the work had finished and the wait missed it.
