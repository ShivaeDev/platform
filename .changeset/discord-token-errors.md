---
"@shivaedev/discord": patch
---

### Fixed

- `@shivaedev/discord`: A webhook or interaction call that fails at the transport, or whose answer is cut off mid-body, no longer carries its token in `DiscordTransportError`. The failure's message, JSON and cause chain name the call by its tokenless URL (`/webhooks/42/:token`); `DiscordTransportError` now carries `method` and that `url`, and its `cause` keeps the failure's kind and underlying cause without the request.
