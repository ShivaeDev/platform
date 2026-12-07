---
"@shivaedev/build": minor
---

### Added

- `generate` carries a template literal, alone or in a union with string literals such as `` "root" | "trash" | `node-${string}` ``, as the one schema the module's imports export whose `Type` has exactly those members, also inside `Schema.NullOr` and `Schema.optionalKey`, and refuses it with the union to export when no schema or more than one matches. A union of a branded type with literals, such as `ItemId | "none"`, is refused the same way unless one exported schema has exactly that union as its `Type`.
