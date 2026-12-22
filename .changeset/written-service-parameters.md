---
"@shivaedev/quality": patch
---

### Changed

- `effect/service-parameters` decides from the type written at the parameter instead of collecting every service that the package can reach, so it takes a few seconds in the largest repositories. It now also reports a parameter written `typeof Store.Service` where it used to miss it. It no longer reports plain data that a `Context.Reference` or a schema describes, objects of Layers, parameters without a written type, or shapes that are declared in another file than their service. Remove baseline entries that no longer match with `quality baseline tighten`.
