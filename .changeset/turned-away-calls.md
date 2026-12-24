---
"@shivaedev/server": minor
---

### Added

- When the server turns away a call because it no longer has the operation or cannot read its payload, it logs an error with the operation's name and the reason, never the content. The call of an installed app that is older than the server is now on the Errors page and in its mail. It failed there without a word before.
