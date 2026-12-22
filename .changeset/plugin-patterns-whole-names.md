---
"@shivaedev/quality": patch
---

### Fixed

- The Biome plugins for schema names, service Layers and test bodies compare whole names. A schema built with `Schema.NullishOr` or `Schema.DateFromMillis` now needs a PascalCase name too, and a Layer called `LiveReload` or a function called `latest` is no longer reported.
