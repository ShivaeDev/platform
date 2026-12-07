---
"@shivaedev/discord": minor
---

### Added

- A Discord status failure carries the answer decoded as `DiscordErrorBody` (`code`, `message`, `errors`) in `errorBody`, read from a 16 KiB excerpt so the nested field errors fit.
- `DiscordTransportError` carries the HTTP client failure as `cause`, in Effect's serializable `HttpClientErrorSchema` form.
- `request` and `DiscordRest.request` take `options.maxBodyBytes`, replacing the 1 MiB response limit for one call.

### Fixed

- Rate-limit route keys no longer hold webhook or interaction tokens; a webhook's major is its id.
