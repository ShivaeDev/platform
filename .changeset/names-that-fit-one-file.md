---
"@shivaedev/quality": patch
---

### Changed

- `tests/story-specs`, `tests/story-engine` and `tests/follow` suggest a file name that fits one file only: `predictor.materials.test.ts` becomes `predictorMaterials.unit.spec.ts`, no longer `predictor.unit.test.ts`, which its neighbours were told to take as well.
- `tests/story-specs` tells a `.unit` test that reaches the file system to import content that ships with the app as a module, and its description says what a `.unit` test may do.
