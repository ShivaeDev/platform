---
"@shivaedev/build": minor
"@shivaedev/contract": minor
---

### Added

- `@shivaedev/build`: the generator writes the `transient` tags of a query written with `run` into its wire entry, so the browser reads the query again on its own when one of those failures clears.
- `@shivaedev/contract`: a query written with `run` can list in `transient` the rejections its run or read policy raises that a second read can change, and `clientContract` hands a wire entry's `transient` tags to the browser's query.
