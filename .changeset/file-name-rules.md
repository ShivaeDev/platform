---
"@shivaedev/quality": patch
---

### Changed

- `files/other-names` now checks the name an author gives a variant of `tsconfig.json` and every `*.config.*` document, asset or data file: `tsconfig.Build.json` is named `tsconfig.build.json`.
- `files/folder-names` accepts every folder directly under `src/` of an Android module, because each is a source set, and every `.lproj` folder. An Android module is recognised by its `src/main/AndroidManifest.xml`.
