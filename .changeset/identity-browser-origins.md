---
"@shivaedev/identity": minor
"@shivaedev/mcp": minor
---

### Breaking

- `@shivaedev/identity`: an app lists its browser origins once, as `{ allow, missing, sameOrigin? }` options on `betterAuthMount(auth, { origin })`; the mount builds the `trustedOrigins` policy it returns on `sessions.origin`, and Better Auth's CSRF and callback checks trust the same `allow` list. The declaration's Better Auth options no longer accept `trustedOrigins`. To migrate, delete `trustedOrigins` from the options you pass to `defineAuth` (and from any `Omit<BetterAuthOptions, "secret">` constraint, which becomes `Omit<BetterAuthOptions, "secret" | "trustedOrigins">`), move the options of the `trustedOrigins({ allow, missing, sameOrigin })` call you put on `SessionPolicy.origin` into the mount's options as `origin: { allow, missing, sameOrigin }`, and provide `mounted.sessions` as the `SessionPolicy` instead of spreading it beside your own `origin`. An app whose policy was `PUBLIC_URL`'s origin with `missing: "allow"`, or in development `sameOrigin: true` with an empty list, can drop `origin` entirely: that is the mount's default. A sibling or callback origin that only Better Auth trusted before now goes in the `allow` list, which also gives it credentialed CORS and RPC admission.
- `@shivaedev/identity`: `nativeTrustedOrigins` is removed from `server/better-auth/adapters/bearerSessions.ts`. Delete the call and list the browser origins it combined in the mount's `origin` options; the mount adds the declaration's `nativeOrigins` to Better Auth's trusted origins itself.
- `@shivaedev/mcp`: `betterAuthMcp` takes the whole mount as `mounted` instead of `auth` and `origin`, and its OAuth endpoints admit the mount's `sessions.origin`. Replace `betterAuthMcp({ auth: mounted.auth, origin, resource })` with `betterAuthMcp({ mounted, resource })` and move any origins you passed as `origin` into the mount's `origin` options.

### Added

- `@shivaedev/identity`: without an `origin` option, the mount's `sessions.origin` admits the configured `PUBLIC_URL` origin and requests without an Origin, or, without `PUBLIC_URL` in development and tests, the host's own loopback authority and requests without an Origin.
