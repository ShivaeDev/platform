# Changelog

## 0.5.0 - 2026-12-31

### Added

- `send(command, input)` gives a control of `@shivaedev/kit` a contract's command to run.
- `pageLink` marks where somebody is and is not there for whoever may not open the page. `backLink` leads back to where somebody came from. A view is given `goTo`, and `Here` says where somebody is.
- The next page's code and answers are asked for as soon as a finger or the pointer is on its link, and a screen reader hears when a page opens, loads or fails.

### Breaking

- `Send` from `ui/Send.ts` is `SendCommand` from `ui/SendCommand.ts`. Only code that reads commands by their tag names it.
- `SignOut` fails with `StillSignedIn`, which has a `message`, instead of the bare error of the session.
- On Effect UI, `page(path, { who, queries, title, view })` from `@shivaedev/client/ui/page.ts` defines a page. `signedIn`, `allowed`, `invited`, `signedOut`, `anybody`, `marketing`, `visitorsSee` and `framed` are gone from `ui/pages.ts`. Instead of `Note: signedIn(NotePage, ({ params }) => params)` with a `queryView`, write `NotePage: page("/notes/:id", { queries: ({ params }) => …, title, view, who: "signedIn" })`. A permission is `who: ReadNotes`, `marketing` is `prerendered: true`, `framed` is `frame`, and in place of `visitorsSee` two pages have the same address, one of them for visitors.
- `queryView` gives `view` one object, so `(h, { note }, { refresh, props })` is `(h, { id, note, refresh })`.

## 0.4.0 - 2026-12-31

### Added

- A ready part that a package brings names what it needs from the app: `makeAuth()`, a contract in `connect`, or a page at an address. An app that lacks one does not compile, and TypeScript says what to add.

### Breaking

- Import the types `Auth` and `AuthActions` from `@shivaedev/client/Auth.ts` instead of `@shivaedev/client/adapters/makeAuth.ts`.

## 0.3.0 - 2026-12-31

### Added

- On Effect UI, `shell` gets the route of the page as its third argument, and `atComputer` tells a component whether it is shown in a wide window with a mouse.
- On Effect UI, `marketing` pages and the pages for visitors are written as finished HTML by the build with `prerenderApp`, and `visitorsSee` gives one address a page of its own for visitors. `Theme` holds the choice of light or dark.

### Fixed

- On Effect UI, a visitor who opens sign-in sees it at once, not only when the app knows that nobody is signed in.
- `openApp` compiles for an app whose components move to another page with `Router.push`.
- On Effect UI, a page no longer stays blank when the window changes at the very moment the page opens.

## 0.2.0 - 2026-12-31

### Added

- `endsSession` runs a command that ends the session, such as the deletion of an account, and the next page tells what happened.
- `openDrafts` opens the drafts of a device.
- `framed` puts a frame around pages that belong together, such as a menu, and `leadsTo` sends people on from an address. The view of a `queryView` can tell the component around it something with `events`.
- Open an app on Effect UI. `sessionApp` takes one page for each route and who may see it, sends a visitor to sign in and back, and gives each person a registry of their own. `connect` makes the app's client, `live` lets a component read a contract's query, `sends` sends a command, `Session` and `SignOut` belong to whoever is signed in, and `openApp` shows it all in the page.
- A page of an Effect UI app that crashes keeps the menu, tells the host and offers another try, which reads the page's data again. `failure` on `sessionApp` replaces the words.
- under `sessionApp`, a visitor's page has the corner for notices too, so its components can use `sends` and forms.
- `queryView` draws what a contract's queries answer, and says so with Retry when they cannot be read. As a page it opens once they have answered, and the page before it stays until then. A read that fails while its answer is on the screen becomes a notice. `failure` and `loading` on `sessionApp` replace how both look, and `Opening` tells the shell that a page is on its way.
- An app on Effect UI says that a new version is ready, with Reload, or with what an installed app needs. What a page from before a deployment can no longer do offers the same in place of Retry, and `failure` on `sessionApp` gets the word for it as `retryLabel`.
- Notices tell what a command did or why it failed, with Undo and Retry. They stay when the page goes, and so does the command.
- The queries of a page load as soon as a finger or the pointer is on a link to it. A `queryView` whose props change keeps its last answer until the next one is there, and tells a failure in a notice.
- `sessionApp` takes `parts`, through which a package keeps queries loaded for whoever is signed in and acts before they sign out. `openWithRetry` runs an app whose start can fail and offers the person another try, and `messageRoot` is the place for a message of your own.
- Signing in or out on one page of a browser does the same on its other open pages, at once.

### Changed

- A page whose data somebody else deleted stays open on Effect UI and a notice says so, so that typed text is not lost. It still goes at once when the person may no longer see it.
- On Effect UI, the page opens its new connection once when the session is asked for again, not once for each contract.

### Fixed

- On Effect UI, a session that replaces another one of the same person gets a new connection at once. The first command after a password change was refused with "Sign in to continue".
- On Effect UI, a command sent with `silent: true` whose component has gone when it fails says so in the corner of the page, with Retry when the server was out of reach.
- An app on Effect UI that knows who is signed in before its first view sends them on from a page that is not for them. The page stayed empty.
- a page on Effect UI that finds nobody signed in removes the answers stored on the device, also when the session ended while no page was open.
- An app on Effect UI opens after a slow start. When the browser was busy while it started, the page stayed empty.
- `Story.explore` can finish with a component that `sends` a command, and a failure without words that comes after its component has gone says that something went wrong instead of nothing.

## 0.1.0 - 2026-12-31

### Added

- The session, the host's address, the colour theme, tracing and the words for a failed call, without React. An app on Effect UI will stand on the same package.
