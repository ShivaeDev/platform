---
"@shivaedev/build": patch
---

### Changed

- The generator reads the parts of a registration only from an `AppModule` that `@shivaedev/server` declares as a type alias, as every release since that alias does. With an older server that declares an interface, `generate` stops and says to install both packages from the same Platform release.
