---
"@shivaedev/quality": minor
---

### Breaking

- The import rules read modules and resolve imports with TypeScript 7. The `ImportCompiler` service, `ImportAnalysisFailure` and `readTrees` are gone. A custom rule yields `importGraph(inputs)` from `@shivaedev/quality/imports/graph.ts` for the graph, and `sourceTrees(files)` of the `Compiler` service for the trees. The graph has no `unresolved` list and its edges no `missing` flag: an import of a file that does not exist has no edge, and the type checker reports it.
- An import resolves as the nearest `tsconfig.json` says. Quality no longer looks for a referenced project that includes the file, so give a folder that needs other path aliases or conditions its own `tsconfig.json`.
- A `require` call in a TypeScript file and an `@import` in a JSDoc comment no longer count as imports. Write an `import`.
- `code/unused` accepts a module that a script declares with `declare module` in every workspace, not only in the project that includes the script.

### Changed

- `imports/runtime` takes the names of browser globals from TypeScript's DOM library and leaves out every name that Node also has. Shared code may now use `CloseEvent` and `ErrorEvent`, and `CSS` counts as a browser global.
