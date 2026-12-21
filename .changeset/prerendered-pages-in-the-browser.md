---
"@shivaedev/build": minor
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: Every router `SessionApp` mounts sets `document.title` and `<meta name="description">` from the deepest route whose `head` names them, after each navigation and when a session's routes take over. A route that names neither gets the app's own back.
- `@shivaedev/react`: `prerenderPages` adds `og:title` and `og:description` from a marketing page's title and description. Its new `image` option, such as `image: "/social.png"` or an http or https address, adds an `og:image` with it to every page; any other value fails with a `PrerenderFailure`.
- `@shivaedev/react`: `SessionBoundary` takes `keepSignedOut`, which keeps the `signedOut` tree mounted, in the same place, beside a session's subtree until it turns `false`.
- `@shivaedev/build`: `vite build` writes an `og:image` that names a path as the path's address under the origin of `PUBLIC_URL`; a deployment's build without `PUBLIC_URL` then fails, saying to set it.
- `@shivaedev/build`: `vite build` writes `dist/prerendered.json`, `{ "paths": [...] }`, listing the prerendered pages, for a service worker to fetch and send those paths to the server instead of answering them with the app shell.
- `@shivaedev/build`: A prerendered page's own `<title>` or `<meta name="description">` replaces the app's and keeps the app's value in a `data-default` attribute, where the browser finds it for a route that names none.

### Fixed

- `@shivaedev/react`: A session remembered on the device no longer breaks the hydration of a prerendered page and shows the page twice. `SessionApp` leaves it out of the render that hydrates, keeps the sent page on screen while the session's routes load, and swaps them in one commit, with no blank frame.
- `@shivaedev/build`: A prerendered page whose title or head contains `$` keeps it as written instead of reading it as a replacement pattern.
