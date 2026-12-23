---
"@shivaedev/identity": patch
---

### Fixed

- An operator who looks for a person finds all their calls: an operation with a `subject` now carries `user.id` in the trace and `userId` in its logs, as the other guarded operations do. When somebody works on another person's data, both name the one who acts. A refused attempt has the `user.id` too.

### Changed

- An app that starts with a wrong entry in `nativeOrigins` is told which entry it is and how to write it.
