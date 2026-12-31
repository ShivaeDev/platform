---
"@shivaedev/jobs": patch
---

### Fixed

- A job whose worker process crashed starts again after one to two minutes. It used to wait for its whole time limit, which is 15 minutes unless the queue sets another. A handler that computes for a minute without a pause now runs a second time beside itself; move such work to a worker thread.
