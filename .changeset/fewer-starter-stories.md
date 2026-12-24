---
"@shivaedev/create-app": patch
---

### Changed

- A new app starts with 19 stories instead of 29, so its tests run faster. The stories about the ready account page and the sign-in with Google stay in Platform.
- An app that updates loses `src/test-support/account.ts` and the `accountRows` verb. A story that uses them opens the account page with `appScreen({ account, route: "/account" })` and reads its rows with `controlTexts("section button[aria-label]")`.
