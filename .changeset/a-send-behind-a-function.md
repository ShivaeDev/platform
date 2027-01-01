---
"@shivaedev/client": patch
---

### Fixed

- `@shivaedev/client`: `coming` and `sending` count a command that a function of your own led to with another `send`. Until now they saw only the function, so what somebody added that way stood in the list only once the server had it.
