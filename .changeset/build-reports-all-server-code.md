---
"@shivaedev/build": minor
---

### Changed

- The bundle check reports every server module the browser reaches, each with its import chain, instead of the nearest one.

### Fixed

- The dev server takes a refusal off the page when its repair restores the last generated files, such as an undone edit.

### Breaking

- `oldFormFolders` is gone from `appViteConfig`'s fourth argument and from `buildPlugin`, which takes no argument now. Move each listed feature to `defineModule`, import its generated client in the browser, and remove the option.
- `@shivaedev/build/adapters/vitePlugin.ts` is now `@shivaedev/build/adapters/buildPlugin.ts`. A Vite config that uses `buildPlugin` without `appViteConfig` changes that import.
