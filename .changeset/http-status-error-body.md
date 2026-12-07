---
"@shivaedev/http": minor
---

### Added

- `checkStatus(response, options)` and `filterStatus(client, options)` take `errorSchema`, as the read client does: a status failure whose excerpt decodes through it carries `errorBody`. `excerptBytes` sets the excerpt size, 2048 bytes by default.
