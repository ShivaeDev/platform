---
"@shivaedev/server": patch
"@shivaedev/contract": patch
"@shivaedev/client": patch
---

### Fixed

- `@shivaedev/server`: A command that runs when its server is told to stop, as at every deployment, is finished within 20 seconds and answered. Until now it was cut off, and the person read that the connection broke and that it may have worked.
- `@shivaedev/contract`: A list that comes in a shape that an old page cannot read counts as failed, no longer as a lost connection. A stream of your own that starts without a connection waits for one.
- `@shivaedev/client`: A page from before a deployment says so when it cannot read a list any more. Until now it said that there was no connection.
