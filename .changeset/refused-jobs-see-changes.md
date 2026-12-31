---
"@shivaedev/jobs": patch
---

### Fixed

- A change is no longer missed when its job is refused because a job with the same key already waits. In a `stately` or `exclusive` queue, the waiting job could start before the transaction that asked for another one had committed, and then read the old rows. It now starts after that commit.
