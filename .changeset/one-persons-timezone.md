---
"@shivaedev/identity": patch
---

### Fixed

- When somebody saves a new time zone, only that person's open pages are read again. Before, every open query that asks for the account's zone or its days ran again for everybody.
