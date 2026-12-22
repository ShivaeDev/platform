---
"@shivaedev/build": minor
"@shivaedev/react": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/react`: `useTheme` reads and changes the light or dark theme a person chose: `const { choose, theme } = useTheme()`. Every open tab follows, and the browser's bar takes the page's color.
- `@shivaedev/build`: `data-theme="system"`, `"light"` or `"dark"` on the `<html>` of `index.html` names the theme of a person who has not chosen one, and the build turns every page light or dark before its first paint. An app with a theme picker of its own then deletes the inline script and the `theme-color` tags of `index.html`, the code that reads and writes the `theme` storage key, listens to `prefers-color-scheme` and sets the `dark` and `light` classes, and its call where the app starts. In its stylesheet `:root` says `color-scheme: light`, `:root.dark` says `color-scheme: dark`, and `:root.light` goes.
- `@shivaedev/test-story`: `phoneTheme` from `client/phoneTheme.ts` turns the phone light or dark in a story.
