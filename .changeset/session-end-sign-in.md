---
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: a visitor whose session ends while the app is open lands on the sign-in page once. Before, a `queryRoute` read that answered `Unauthorized` sent them to sign-in, and a sign-in page for signed-out visitors only sent them back while the session check was still in flight, until TanStack stopped with "Too many redirects" and the page showed its load failure. Now the router treats the session as ended from that read on.
