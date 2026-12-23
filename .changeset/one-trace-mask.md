---
"@shivaedev/server": patch
---

### Fixed

- `@shivaedev/server`: The host's own traces mask the ids in the addresses on a span's links, in lists and in nested values, as they already did on the span itself.
- `@shivaedev/server`: A page's trace masks the codes and tokens in the names of its spans and events, and the ids in a list of addresses.
