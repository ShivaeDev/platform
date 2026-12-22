---
"@shivaedev/webhooks": patch
---

### Changed

- A repeated webhook delivery is answered with `already received` instead of `already queued`, which was untrue for a delivery that had been ignored.
