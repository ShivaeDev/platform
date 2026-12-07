---
"@shivaedev/identity": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/identity`: `betterAuthMount` takes the Better Auth secret one way, as the mount's `secret` Effect `Config`, which defaults to `Config.Redacted("BETTER_AUTH_SECRET")`. The declaration's options no longer accept `secret`, and passing it fails to compile. Move `defineAuth({ options: { secret, ... } })` to `betterAuthMount(AppAuth, { secret: Config.succeed(Redacted.make(secret)) })`. An application whose secret lives under another variable passes `secret: Config.Redacted("NAME")`. Applications that set `BETTER_AUTH_SECRET` change nothing.
- `@shivaedev/test-kits`: `storyAuth` and `mintUser` always mount with `AUTH_TEST_SECRET` instead of a secret taken from the declaration. Run the story's host with `BETTER_AUTH_SECRET` set to `AUTH_TEST_SECRET`, or mount it with `secret: Config.succeed(Redacted.make(AUTH_TEST_SECRET))`.
