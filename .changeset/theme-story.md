---
"@shivaedev/test-kits": minor
"@shivaedev/create-app": patch
"@shivaedev/quality": patch
---

### Added

- `@shivaedev/test-kits`: `themeStory` from `theme/adapters/story.ts` is the story kit that checks an app's colors. Delete your own `themeStyles.ts` or `theme.ts`, and write `themeStory(new URL("./main.css", import.meta.url))` in `themes.spec.ts`. Your own text colors go into `unreadableColors(["highlight"])`, and `contrast` measures one pair.

### Changed

- `@shivaedev/create-app`: A new app checks its colors with platform's story kit and has no file for it.
- `@shivaedev/quality`: `tests/story-specs` takes `themeStory` for the story kit that it is.
