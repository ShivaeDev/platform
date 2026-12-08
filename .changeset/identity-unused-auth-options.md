---
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/identity`: `betterAuthMount` no longer takes `clientIp: "railway"`. On Railway, set `AUTH_CLIENT_IP_HEADER=x-real-ip` with `TRUSTED_PROXY=100.64.0.0/10`, as `@shivaedev/deploy`'s `webService` already does; auth then reads `X-Real-IP` and ignores client-sent `X-Forwarded-For`.
- `@shivaedev/identity`: `betterAuthMount` no longer takes `hardening`, so an email change always requires the account's current password. Send `password` with every `change-email` request, as `changeEmail(client)` already does.
- `@shivaedev/identity`: `betterAuthMount` no longer takes `enabledPaths`, so the `provider-only` preset closes all of its endpoints. To keep an endpoint, leave out the preset and close the others in the Better Auth options' `disabledPaths`.
- `@shivaedev/identity`: `requestTracingLayer` no longer takes `header`; request ids are read from `x-request-id`. Send the caller's id in that header.
- `@shivaedev/identity`: `accountData` no longer takes a user reference as its second argument; the coverage check reads the user table from the auth declaration's `user.modelName`. Name the user table there.
- `@shivaedev/identity`: `withHardening` moves from `server/better-auth/adapters/hardening.ts` to `server/better-auth/adapters/withHardening.ts`; import it from the new path. It no longer takes a second argument, and `BetterAuthHardeningOptions` is removed. Call `withHardening(options)`.
- `@shivaedev/identity`: `providerOnlyOptions` from `server/better-auth/adapters/providerOnlyOptions.ts` no longer takes `enabledPaths`. Call `providerOnlyOptions(options)`.
- `@shivaedev/identity`: `mountSettings` from `server/better-auth/mountSettings.ts` no longer takes `clientIp`, and it reads neither `AUTH_CLIENT_IP_HEADER` nor `TRUSTED_PROXY`; the mount resolves client addresses from the host's `HostClientAddress`. Call `mountSettings(options)`, and read `clientIpHeader` and `trustedProxy` from no mount setting.
