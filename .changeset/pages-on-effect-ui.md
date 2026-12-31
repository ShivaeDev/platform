---
"@shivaedev/client": minor
"@shivaedev/admin": minor
"@shivaedev/build": minor
"@shivaedev/server": minor
"@shivaedev/test-kits": minor
"@shivaedev/contract": minor
"@shivaedev/form": patch
"@shivaedev/kit": patch
---

### Breaking

- `@shivaedev/client`: On Effect UI, `page(path, { who, queries, title, view })` from `@shivaedev/client/ui/page.ts` defines a page. `signedIn`, `allowed`, `invited`, `signedOut`, `anybody`, `marketing`, `visitorsSee` and `framed` are gone from `ui/pages.ts`. Instead of `Note: signedIn(NotePage, ({ params }) => params)` with a `queryView`, write `NotePage: page("/notes/:id", { queries: ({ params }) => …, title, view, who: "signedIn" })`. A permission is `who: ReadNotes`, `marketing` is `prerendered: true`, `framed` is `frame`, and in place of `visitorsSee` two pages have the same address, one of them for visitors.
- `@shivaedev/client`: `queryView` gives `view` one object, so `(h, { note }, { refresh, props })` is `(h, { id, note, refresh })`.
- `@shivaedev/admin`: On Effect UI, admin pages are pages with an address below `/admin/`, and `adminArea` and `adminPages` are gone. Spread `adminRoutes` into `Route.union` and `adminContracts` into `connect`, and hand all pages of the app to `withAdmin(api, pages)`.
- `@shivaedev/test-kits`: A story of an app on Effect UI stops where a page does not have one `main` and one `h1`, or several unnamed menus, and says what to write.

### Added

- `@shivaedev/build`: `pnpm generate` finds every exported `page` and writes the routes, the contracts and the list of pages, each loaded when somebody goes there.
- `@shivaedev/client`: `pageLink` marks where somebody is and is not there for whoever may not open the page. `backLink` leads back to where somebody came from. A view is given `goTo`, and `Here` says where somebody is.
- `@shivaedev/client`: The next page's code and answers are asked for as soon as a finger or the pointer is on its link, and a screen reader hears when a page opens, loads or fails.
- `@shivaedev/contract`: `Bound.ts` exports `ContractQuery` and `CheckedCommand`, the types of a query and a command that a page or a button takes.
- `@shivaedev/server`: The code of the page at an address comes together with the app's own.

### Fixed

- `@shivaedev/form`: What somebody typed is never in the address when they press Save before the app has started.
- `@shivaedev/kit`: A `Dialog` or a `Popover` closes once somebody follows a link in it.
- `@shivaedev/kit`: A page for visitors with a button or a dialog that needs somebody signed in does not compile, and neither does one that needs a contract the app has not named.
