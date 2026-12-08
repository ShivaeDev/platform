---
"@shivaedev/identity": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/identity`: `betterAuthMount` reads the Better Auth secret only from `BETTER_AUTH_SECRET`. The declaration's options no longer accept `secret`, and passing it fails to compile. Remove `secret` from `defineAuth({ options })` and set `BETTER_AUTH_SECRET`; a story supplies it through the `ConfigProvider` it gives the mount. Applications that set `BETTER_AUTH_SECRET` change nothing. A function typed over the declaration's options, such as `appAuth<const TOptions extends BetterAuthOptions>(options: TOptions)`, or a value typed as `BetterAuthOptions`, no longer compiles with `defineAuth` or `betterAuthMount`. Constrain it to `Omit<BetterAuthOptions, "secret">` instead.
- `@shivaedev/test-kits`: `storyAuth` and `mintUser` always mount with `AUTH_TEST_SECRET` instead of a secret taken from the declaration. Run the story's host with `BETTER_AUTH_SECRET` set to `AUTH_TEST_SECRET`.
