---
"@shivaedev/test-story": patch
---

### Changed

- `settle`, `sync`, `gone` and `navigatedAway` of a `screenDriver` wait up to 10 seconds instead of 3, because a page can take that long on a busy machine. Remove a driver's `timeoutMs` of up to 10 seconds that only made room for this. A `find` that waits for the code of a page keeps its own `timeout`, unless the page shows that it is loading.
- `find` and `findText` wait longer than 3 seconds as well while one of the driver's signals is busy, up to 10 seconds. Before, only what the page showed counted, so a page without a loading text ended the wait.
- A wait sees a React update that comes after the driver's signals are idle, such as the state set once a response is read. Before, the update stayed off the page until the wait ended.
