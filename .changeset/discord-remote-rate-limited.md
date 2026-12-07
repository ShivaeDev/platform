---
"@shivaedev/discord": minor
---

### Breaking

- Discord REST calls that exhaust their rate-limit retries fail with `RemoteRateLimited` from `@shivaedev/http/errors.ts` instead of `DiscordRateLimited`, which is removed. The error carries the method, the request URL, status 429 and `retryAfter` as the UTC `DateTime` that Discord's final `retry_after` names, so one handler covers rate limits from Discord and every other HTTP integration. Replace `Effect.catchTag("DiscordRateLimited", …)` with `Effect.catchTag("RemoteRateLimited", …)`, and read the retry instant from the `DateTime` in `retryAfter` instead of a number of seconds.
