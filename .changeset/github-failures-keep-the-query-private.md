---
"@shivaedev/github": patch
---

### Fixed

- When GitHub drops a request, the failure no longer carries the query of its address, so a private search or a private `ref` cannot reach a log through it. No token was ever in it. The failure still names the path and why the connection broke, and a call that GitHub leaves unanswered now says so in its cause.
