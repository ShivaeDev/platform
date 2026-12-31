---
"@shivaedev/jobs": patch
"@shivaedev/test-kits": patch
---

### Changed

- `@shivaedev/jobs`: Read all of an app's queues at once when it starts, and only create or change those that differ. With 15 jobs on a local database this takes 1 instead of 50 ms, and a worker does it twice. Farther from the database the difference grows with every round trip.
- `@shivaedev/test-kits`: Learn an app's queues from that read.
