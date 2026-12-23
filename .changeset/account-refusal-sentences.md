---
"@shivaedev/identity": patch
---

### Changed

- When a sign-in form cannot reach the server, it now says "The server could not be reached. Check your connection and try again." When the server answers with an error that has no sentence of its own, the form says "That did not work. Try again in a moment." Both used to say "The account could not be reached."
- A sign-up with an email address that already has an account now ends with "Sign in instead."
