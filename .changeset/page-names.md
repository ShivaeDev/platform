---
"@shivaedev/react": minor
"@shivaedev/admin": patch
"@shivaedev/mcp": patch
"@shivaedev/create-app": patch
---

### Added

- `@shivaedev/react`: `title` in a route's `staticData` names the page in the browser tab and the history too, with the app's name from `index.html` behind it, such as "Note · Notes". A title in the route's `head` still shows as you write it.
- `@shivaedev/react`: A new page puts the keyboard and the screen reader at its `<h1>`, unless something on it already has the focus.
- `@shivaedev/react`: After a save or an action, the button that was disabled meanwhile has the focus again, and a refused form puts the person into the first field with `aria-invalid`.

### Changed

- `@shivaedev/admin`: Each administration page has its own name in the browser tab, such as "Errors · Notes".
- `@shivaedev/mcp`: The page that asks whether a program may connect has its own name in the browser tab.
- `@shivaedev/create-app`: The pages of a new app, and the page that `create-app resource` writes, have their own names in the browser tab.
