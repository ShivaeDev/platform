---
"@shivaedev/identity": patch
---

### Fixed

- Somebody who uses the app in a browser every day stays signed in. Before, they were signed out seven days after they signed in: when a query or command was the first request after a day, it renewed the session, and the browser never got the new cookie.
