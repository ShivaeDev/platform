---
"@shivaedev/account": patch
"@shivaedev/identity": patch
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/identity`: A link that confirms an account no longer replaces whoever is signed in with the owner of the link. It is refused with `INVALID_USER`, except for a guest. This matters for an app with `autoSignInAfterVerification`, where anybody could send the link of their own account.
- `@shivaedev/identity`: Whoever asks for a new email address twice within a minute is refused with `RATE_LIMITED`. Until now the second ask looked accepted and sent nothing, so a person who corrected a typo could approve the mistyped address and lose the account.
- `@shivaedev/react`: The page of `confirmEmailPage` says that a link is for another account than the one that is signed in.
- `@shivaedev/account`: The confirmation page says that a link is for another account than the one that is signed in.
