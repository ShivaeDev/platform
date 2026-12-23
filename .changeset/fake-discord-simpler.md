---
"@shivaedev/test-kits": patch
---

### Changed

- `@shivaedev/test-kits`: The fake Discord counts the space around an embed's text in its limits. `denyGuild` for a guild that is already denied adds nothing, so one `lift` gives the bot access again.
