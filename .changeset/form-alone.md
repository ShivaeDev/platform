---
"@shivaedev/form": minor
"@shivaedev/client": minor
"@shivaedev/kit": minor
"@shivaedev/contract": patch
---

### Added

- `@shivaedev/form`: The form works in any Effect UI app, without the rest of Platform. Give `formLayer({ person })` beside your own services where you mount the app. [How](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/any-app.md)
- `@shivaedev/form`: The `run` of a form may ask for services of your own. The page names them among its requirements, so the app doesn't compile without them.
- `@shivaedev/client`: The `run` of a command of your own may ask for services of your own, as in a form. The one nearest to the button is used, also by Try again and Undo.
- `@shivaedev/kit`: A page that names no colors gets a gray of the browser's own, and the words on `--primary` are black or white where you don't say `--primary-foreground`.

### Fixed

- `@shivaedev/form`: Pressing save on a page that a server drew, before the app has started, no longer reloads the page and loses what was typed.
- `@shivaedev/form`: Two visitors of one page that a server drew no longer save something new under the same id.
- `@shivaedev/kit`: In a built page without a `color-scheme` in its CSS, a button no longer loses its color under the mouse.
- `@shivaedev/client`: When another server can't be reached over HTTP, people read that the connection is missing and not "Something went wrong".
- `@shivaedev/contract`: A timeout of your own Effect reads "Something went wrong. Try again." and not Effect's words for it.
