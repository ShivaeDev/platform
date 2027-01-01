---
"@shivaedev/account": minor
"@shivaedev/identity": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/identity`: Confirming an address is stricter. The link in the mail works where the person is signed in and in the browser that signed up. Anywhere else, such as on a phone after a sign-up on a computer, the person signs in first. The pages of `account` and `react` lead there by themselves. A page of your own for the link handles the new refusal `SIGN_IN_TO_CONFIRM` and leads to `/sign-in?returnTo=` and its own address. A sign-in page of your own keeps `returnTo` in its address and uses `signIn` of `makeAuth().actions`, which takes the link along. A test that opens such a link signed out signs in first.
- `@shivaedev/identity`: `user.changeEmail.updateEmailWithoutVerification` is a type error and has no effect. An address changes once the link that was sent to it is used. Delete the option.
- `@shivaedev/account`: `SignedOutPage` has one more page, `ConfirmEmailSignIn`. A frame that words or draws each page by its name adds it.

### Changed

- `@shivaedev/identity`: A new password that somebody chose through their mail confirms their address. Where nobody had confirmed it before, provider accounts that were added until then are removed.
- `@shivaedev/react`: The page behind a confirmation link asks for the sign-in where it is needed.
