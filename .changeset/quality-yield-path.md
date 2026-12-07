---
"@shivaedev/quality": minor
---

### Breaking

- Quality's exported Effects that work with paths, such as `loadConfig`, the hook, baseline and inventory helpers and the `RuleServices` a rule check may require, now read `Path.Path` from the environment instead of building Node's inline. A tool that calls them directly provides `NodePath.layer` (or `NodeServices.layer`) next to the `FileSystem` it already provides; the `quality` CLI and `QualityTesting.scanned` already do.
