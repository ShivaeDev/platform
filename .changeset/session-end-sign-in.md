---
"@shivaedev/react": patch
---

### Fixed

- A visitor whose session ends while the app is open lands on sign-in once instead of looping. A read that answered `Unauthorized` sent them to sign-in, and the guest-only guard sent them straight back while the auth owner's session check was still in flight, until TanStack stopped with "Too many redirects". The sign-in page that redirect opens now keeps the visitor on that history entry, and every other page still follows the session the auth owner reports.
