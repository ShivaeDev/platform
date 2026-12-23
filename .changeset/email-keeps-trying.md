---
"@shivaedev/email": patch
---

### Changed

- `@shivaedev/email`: an email is tried ten times over 8 to 17 minutes, as every other job is; before, it was given up after four attempts in about 3 to 7 minutes. The first retry comes after one to two seconds in place of 30 to 60. An email that Resend refuses for good still ends at once with `PermanentFailure`, and a rate limit still waits for as long as Resend asks. An existing queue takes the new limits at its next start, for emails enqueued after it.
