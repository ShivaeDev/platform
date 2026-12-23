---
"@shivaedev/errors": minor
"@shivaedev/github": minor
"@shivaedev/http": minor
"@shivaedev/discord": minor
"@shivaedev/rate-limit": patch
---

### Changed

- `@shivaedev/rate-limit`: `postgresStore` counts an attempt with one statement instead of a transaction with a lock and up to three more queries. A refused attempt now raises the stored count, and it still does not move the end of its window. The store no longer needs `Reactivity`, and `@shivaedev/sql` is no longer a peer of the package.

### Breaking

- `@shivaedev/errors`: `isConflict`, `isPreconditionFailed`, `isTooManyRequests`, `isPayloadTooLarge` and `isUnsupportedMediaType` are gone. Write `Effect.catchTag("Conflict", …)` in an Effect, or `error instanceof Conflict` in plain code.
- `@shivaedev/github`: `verifyWebhook` takes no schema and only checks the signature. Decode the body after it: `Schema.decodeUnknownEffect(Schema.fromJsonString(MySchema))(new TextDecoder().decode(body))`.
- `@shivaedev/github`: `github.text()` is gone. Use `github.read(path)` and decode its JSON; a file's content is in `content` as base64, and `listPullRequestFiles` gives the patch of each file.
- `@shivaedev/github`: `github.resource()` is gone. `github.observations()` names the resource of each observed limit.
- `@shivaedev/github`: the module `mergeResponseHeaders.ts` is gone, without a replacement.
- `@shivaedev/http`: the module `errorBody.ts` is gone. Pass `errorSchema` to `makeApiClient`, `filterStatus` or `checkStatus`.
- `@shivaedev/discord`: `rest/layer.ts` is gone. Provide `DiscordRest.layer` from `@shivaedev/discord/rest/service.ts`, which needs the same services as `layer` did.
- `@shivaedev/discord`: `DiscordRestLimits` and the modules under `rest-limits/` are gone; the limits are part of `DiscordRest`. In traces, the spans `DiscordRestLimits.wait`, `.observe` and `.refuse` are now `DiscordRest.wait`, `DiscordRest.observe` and `DiscordRest.refuse`.
