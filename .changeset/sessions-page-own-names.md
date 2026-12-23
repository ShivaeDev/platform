---
"@shivaedev/identity": patch
---

### Fixed

- The Sessions page of the admin area works in an application that gives Better Auth's tables or columns names of its own. Before, it always said that authentication is unavailable.
- When the stored sessions cannot be read or ended, the server's log shows why.
