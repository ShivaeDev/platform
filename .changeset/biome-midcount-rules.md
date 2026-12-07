---
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: The Biome preset turns on `noPromiseExecutorReturn`, `noUselessSpread` and `noDynamicDelete`. Give a `new Promise` executor a block body, or use `Promise.withResolvers()` for a promise that settles elsewhere or never. Pass a Set, Map or other iterable straight to `for...of` and `Promise.all` instead of spreading it into an array; to snapshot a live DOM collection, read a static list such as `element.getAttributeNames()`. Instead of deleting a computed key, keep the entries in a `Map` or build the object without the key, for example with `Object.fromEntries(Object.entries(value).filter(...))`.
