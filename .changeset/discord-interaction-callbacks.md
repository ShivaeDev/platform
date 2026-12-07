---
"@shivaedev/discord": patch
---

### Fixed

- Each interaction's callback has its own queue and rate-limit bucket, so an answer Discord holds no longer delays another interaction's answer, and a global rate limit no longer delays interaction callbacks, which Discord exempts from it.
