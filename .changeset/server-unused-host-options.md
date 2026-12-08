---
"@shivaedev/server": minor
---

### Breaking

- `config` on `appHost` and `appDatabase` (`HostCoreOptions` in `@shivaedev/server/hostOptions.ts`) no longer takes `trustedProxy`. Set the `TRUSTED_PROXY` environment variable to the same addresses or CIDR ranges instead. `hostTransport` from `@shivaedev/server/hostTransport.ts` reads only `TRUSTED_PROXY`, and the `TrustedProxyRequired` message names only that setting.
- `AssetOptions` from `@shivaedev/server/AssetOptions.ts`, the `assets` option of `appHost` and `hostAssets`, no longer takes `cacheControl` or `documentHeaders`. Delete them; HTML answers `no-store` with `frame-ancestors 'none'` and `X-Frame-Options: DENY`, fingerprinted assets `public, max-age=31536000, immutable` and other files `no-cache`.
- `@shivaedev/server/assetHeaders.ts` no longer exports `documentHeaders`. `assetHeaders(options, file, pathname)` is now `assetHeaders(options, file)`, and `pageHeaders(options, pathname)` is now `pageHeaders(pathname)`.
- `MigrationOptions` from `@shivaedev/server/MigrationOptions.ts`, the `migrations` option of `appDatabase`, `appHost` and `workerHost`, no longer takes `waitTimeout` or `progressInterval`. Delete them; `"wait"` mode fails after five minutes behind and logs `Still waiting for database migrations` every 30 seconds.
- `@shivaedev/server/applicationServices.ts` is gone, and `AppModule` no longer takes `applicationServices`. Provide such a service in a registration's `services`, `ports` or `requestServices`, or around the host. `OperationServicesNotProvided`'s `problem` text no longer names `applicationServices`.
- `localTracing` from `@shivaedev/server/localTracing.ts` and its `LocalTracingOptions` no longer take `retainedRuns` or `flushInterval`. Delete them; the recorder keeps the five latest finished runs and writes pending spans every second.
