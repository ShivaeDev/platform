---
"@shivaedev/quality": patch
---

### Fixed

- `effect/service-parameters` no longer reports every parameter holding a `Redacted<string>` once a program depends on a service shaped that way, such as discord's `DiscordToken`. A service shaped like another package's data type, one with only Effect's pipe, equality, hashing and inspection methods, is now matched by its tag. A parameter that takes the service itself is still reported, and so is a foreign shape with behaviour, such as a Node server.
