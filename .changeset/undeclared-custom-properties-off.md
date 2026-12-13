---
"@shivaedev/quality": patch
---

### Changed

- The preset turns Biome's `noUndeclaredCustomProperties` off. Its run time multiplies with every layer of components that import a stylesheet, so one `var()` can add minutes to a full run ([biomejs/biome#13721](https://github.com/biomejs/biome/issues/13721)). Prune the rule's entries from your baseline.
