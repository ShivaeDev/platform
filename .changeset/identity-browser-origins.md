---
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/identity`: an app lists its browser origins once, in `betterAuthMount(auth, { origin })`, and Better Auth's CSRF and callback checks trust the same `allow` list. The declaration's Better Auth options no longer accept `trustedOrigins`, and the mount's `sessions` already carries `origin`. To migrate, delete `trustedOrigins` from the options you pass to `defineAuth` (and from any `Omit<BetterAuthOptions, "secret">` constraint, which becomes `Omit<BetterAuthOptions, "secret" | "trustedOrigins">`), move the `trustedOrigins({ allow, missing, sameOrigin })` policy you put on `SessionPolicy.origin` into the mount's options as `origin`, and provide `mounted.sessions` as the `SessionPolicy` instead of spreading it beside your own `origin`. An app whose policy was `PUBLIC_URL`'s origin with `missing: "allow"`, or in development `sameOrigin: true` with an empty list, can drop `origin` entirely: that is the mount's default. A sibling or callback origin that only Better Auth trusted before now goes in the policy's `allow` list, which also gives it credentialed CORS and RPC admission.

### Added

- `@shivaedev/identity`: without an `origin` option, the mount's `sessions.origin` admits the configured `PUBLIC_URL` origin and requests without an Origin, or, without `PUBLIC_URL` in development and tests, the host's own loopback authority and requests without an Origin.
