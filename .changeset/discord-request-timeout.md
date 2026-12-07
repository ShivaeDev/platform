---
"@shivaedev/discord": patch
---

### Fixed

- `@shivaedev/discord`: a REST call that Discord never answers, or whose body never arrives, fails with `DiscordTransportError` after ten seconds instead of holding the service's REST lock forever and blocking every later call. The rate-limit wait before each attempt does not count toward the ten seconds.
