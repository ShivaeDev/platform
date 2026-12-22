---
"@shivaedev/quality": minor
---

### Changed

- Quality no longer installs TypeScript 6.

### Breaking

- `typeScript` is no longer an input of a custom rule. Yield `Compiler` from `@shivaedev/quality/compiler/service.ts` and call `packageProgram(root, directory, files)` for types or `sourceTrees(files)` for syntax. Declare `"@typescript/native": "npm:typescript@<version>"` in your repository, with the version that Quality depends on, for node guards (`@typescript/native/ast`) and flags (`@typescript/native/sync`).
- `TypeScriptProgram` of `rule.ts` is gone. Use `PackageProgram` from `@shivaedev/quality/compiler/packageProgram.ts`.
- `typeScriptProgram.ts` (`typeScriptProgram`, `sourcesProgram`) is gone. Use `packageProgram` of `Compiler`.
- `imports/projects.ts` (`projectsFor`) is gone. Use `resolveModules` of `Compiler`.
- `declaration-files/*` (`DeclarationFiles`) is gone. `Compiler` keeps installed declarations itself, so remove the Layer.
- `rules/parse.ts` (`parse`, `parses`, `withSharedTrees`) is gone. Use `sourceTrees` of `Compiler`, which leaves out files that TypeScript cannot parse and shares each tree.
- `compiler/layers.ts` (`compilerLayers`) is gone. Use `Compiler.layer`.
