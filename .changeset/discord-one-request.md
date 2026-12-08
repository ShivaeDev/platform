---
"@shivaedev/discord": minor
---

### Breaking

- `@shivaedev/discord`: the `request` helper and its module `@shivaedev/discord/request.ts` are gone; `DiscordRest.request` is the one way to call Discord's REST API. Replace `request(method, path, Schema, body, options)` with `(yield* DiscordRest).request(method, path, body, options).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema)))`, importing `DiscordRest` from `@shivaedev/discord/rest/service.ts`. A call that decoded with `Schema.Unknown` drops the decode. Spans lose the outer `Discord.request` span; each call is traced as `DiscordRest.request`.
