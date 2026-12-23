---
"@shivaedev/email": minor
---

### Added

- `authEmailQueue` needs no `paths`. The confirmation emails link to Better Auth's own `/api/auth/verify-email`, which leads to the page the person came from or home, a password reset to `/reset-password`, and the email about an existing account to `/sign-in`. Name in `paths` only what differs, and delete your own confirmation route one release later, because links that are already sent stay valid for an hour.
