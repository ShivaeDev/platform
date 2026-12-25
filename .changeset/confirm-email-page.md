---
"@shivaedev/email": minor
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: `confirmEmailPage({ frame })` from `@shivaedev/react/client/confirmEmailPage.ts` is a ready page at `/confirm-email` for every confirmation link. It confirms the address, goes on to the page the link names with the notice "Email confirmed", and says what to do when a link is spent, a change needs a second link or the server does not answer.

### Breaking

- `@shivaedev/email`: The three confirmation mails of `authEmailQueue` open `/confirm-email` instead of confirming at Better Auth's own address. Add `confirmEmailPage({ frame })` from `@shivaedev/react` to your client modules, where `frame` is a component that takes a `title`, a `description` and `children`. An app that has its own page for these links deletes it, together with its `ApproveEmailChange`, `ConfirmAccount` and `ConfirmNewAddress` entries in `paths`. An app that keeps its own page keeps those entries.
