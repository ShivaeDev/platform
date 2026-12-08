---
"@shivaedev/github": minor
---

### Breaking

- `@shivaedev/github`: `githubApp(config)` decodes the App's private key while its Layer is built, whichever `Config` supplied it, and refuses a key that is not an RSA private key in PKCS#1 or PKCS#8 PEM with `Config.ConfigError` naming `GITHUB_APP_PRIVATE_KEY`, before any request. Such a key used to fail only when the first token was requested, as `GitHubAppError` with reason `"sign"`. Handle an unusable key where the application handles its other `ConfigError`s at startup, and delete startup code that requested a token, such as running the `GitHubToken` Effect after `Effect.isEffect`, only to check the key.
- `@shivaedev/github`: `appJwt` in `appJwt.ts` signs with the decoded key that the new `appSigner(credentials)` returns instead of decoding the PEM on each call, and `GitHubAppCredentials` holds that `signer` in place of `credentials`. Code that called them directly decodes once with `appSigner` and passes its result.
- `@shivaedev/github`: `GitHubAppError` no longer has the reason `"sign"`. The key is decoded when the Layer is built, so signing an App JWT afterwards can only fail on a defect, and `appJwt` dies instead of failing. Delete any branch that matched `reason === "sign"`; an unusable key arrives as the Layer's `ConfigError`.
