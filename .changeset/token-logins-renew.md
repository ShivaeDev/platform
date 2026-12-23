---
"@shivaedev/identity": patch
---

### Fixed

- Somebody who uses only the widgets of an installed app stays signed in. Since identity stopped renewing sessions on queries and commands, a phone that sent only those was signed out seven days after the app itself was last open. A request with a bearer renews its session again; a request with a cookie still leaves that to the auth route.
