---
"@shivaedev/contract": patch
---

### Fixed

- `@shivaedev/contract`: a client whose connection is lost tries again after half a second every time. Before, each loss in the life of a page made the next wait longer, up to five seconds, even after hours of a healthy connection.
- `@shivaedev/contract`: live queries reopen as soon as the socket is connected again. Before, each waited on a schedule of its own that grew with every loss, up to 30 seconds, so a page could show old values while it was connected.
