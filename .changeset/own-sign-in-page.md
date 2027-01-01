---
"@shivaedev/account": patch
"@shivaedev/client": patch
---

### Fixed

- `@shivaedev/client`: A page of your own for visitors may draw account's `ProviderButton` or send an action of the auth, such as `signIn`. TypeScript asked for `who: "signedIn"` there.
