---
"@shivaedev/account": patch
"@shivaedev/admin": patch
"@shivaedev/client": patch
"@shivaedev/email": patch
"@shivaedev/form": patch
"@shivaedev/kit": patch
"@shivaedev/mcp": patch
"@shivaedev/photos": patch
"@shivaedev/react": patch
---

### Changed

- `@shivaedev/client`: The button beside what failed says "Try again" where it said "Retry", also in the corner of the page. A test that presses `Retry` presses `Try again`.
- `@shivaedev/kit`: `Failure` says "Try again" on its button where it said "Retry", unless it gets a `retryLabel`.
- `@shivaedev/react`: The button beside what failed says "Try again" where it said "Retry". The form for a new password says that it also disconnects the person's programs.
- `@shivaedev/photos`: A photo that was not sent has "Try again". With several photos its name for a screen reader is "Try again with photo 2".
- `@shivaedev/email`: The ready sign-in mails name your app in their subjects, such as "Reset your Notes password", and the one for a new password says that its link works once, for one hour. Each function in `copy` of `authEmailQueue` also gets the name as `app`. Write your own `ResetPassword` when `resetPasswordTokenExpiresIn` is not one hour.
- `@shivaedev/form`: An empty `Schema.Redacted` field on Effect UI says what its schema says about it, and "Required" only where the schema says nothing.
- `@shivaedev/mcp`: The page at `/connected-apps` is called "Connected programs". Give the link in your menu the same words.
- `@shivaedev/account`: The form for a new password says that it also disconnects the person's programs, and the one for a new address says "email" where it said "mail". An empty password field says "Enter your password." on every page that asks for one, where it said "Required".
- `@shivaedev/admin`: Somebody who has not used the app in the last 90 days has "No activity lately" in place of "Not in 90 days".
