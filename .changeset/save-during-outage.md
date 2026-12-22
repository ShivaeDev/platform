---
"@shivaedev/contract": patch
---

### Fixed

- A command no longer stays pending while another live query on the page shows that its service is unavailable. It is `reflected` once every query that can be read shows it.
