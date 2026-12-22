---
"@shivaedev/discord": minor
---

### Breaking

- `@shivaedev/discord`: `DiscordRest.request` takes no `options`, and the type `RequestOptions` is gone; every answer has the one 1 MiB limit. Remove the fourth argument, and ask Discord for a smaller page when an answer is larger.
