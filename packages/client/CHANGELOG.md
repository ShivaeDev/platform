# Changelog

## 0.15.0 - 2027-01-02

### Added

- The `run` of a command of your own may ask for services of your own, as in a form. The one nearest to the button is used, also by Try again and Undo.

### Fixed

- When another server can't be reached over HTTP, people read that the connection is missing and not "Something went wrong".
- A mistake in a page is no longer reported a second time in `src/client/main.ts`, where the message did not say what was wrong.

### Breaking

- these files served only React and are gone: `AccountCommands.ts`, `AtomServices.ts`, `adapters/rereadFailedQuery.ts`, `boundOperation.ts`, `offlineProtocol.ts`, `pageAnnouncer.ts`, `queriesFailedWith.ts`, `sessionRecheck.ts` and `signInSearch.ts`.

## 0.14.1 - 2027-01-02

### Fixed

- Somebody who sets a new password is no longer sent to sign in when the server refuses the page's old session more than once before the new one arrives.
- The `onConnect` of an app also runs in its stories. Until now a test kit that listened for the connection took its place, so what the app does there was never tried.
- Two pages at one address, or a missing page for `/*`, stop the build with the reason. Until now it stopped without one.
- A picture for shared links that breaks while the app is built stops the build. Until now the build wrote an empty picture.
- When a form goes after somebody tapped into it and typed, no focus ring appears around the words or the whole part of the page that stood beside it. People who go by Tab still see the ring.

## 0.14.0 - 2027-01-02

### Added

- `personStore(session, days)` keeps something for longer than the seven days of a draft.

## 0.13.1 - 2027-01-02

### Changed

- The button beside what failed says "Try again" where it said "Retry", also in the corner of the page. A test that presses `Retry` presses `Try again`.

### Fixed

- A screen reader says the name of a page once when a link leads to another search of the same page and the answer is slow.
- `onDone: goTo(…)` leads on also when a live update takes the page away before the answer comes, such as the page of a space that somebody leaves. It used to stay on "not found". Whoever went to another page meanwhile stays there.
- When two people press the same thing and the second is refused, their row often goes in the same moment, and the reason with it. It now moves to the corner of the page when the control goes before anybody can have read it.

## 0.13.0 - 2027-01-01

### Added

- When somebody who is signed in opens an app on Effect UI again, the page they last saw at that address stands there at once, and the app replaces it with the page of today when it is ready. On a slow phone the page shows after 0.3 seconds instead of 0.8 to 1.5, and the app itself is ready up to 0.2 seconds later than before. Links in it work from the start; buttons and fields wait for the app. It stays on the device for this person and this release until they sign out, and pages that read from an `admin.` contract are never kept. An app changes nothing for it.
- A page with an element marked `data-shown-once` is not kept for the next start, so a text that somebody may read only once never stands in the browser's storage.

### Fixed

- A link to an address under `/api/` opens the app's own route. Before, the app showed its page for a missing address unless the link had `download`.

## 0.12.0 - 2027-01-01

### Breaking

- `mountIn` of an app takes the key of a second app as its second argument, in place of an object. A test kit that hands over `onOpen` or `onConnect` provides `PageWatch` of `@shivaedev/client/ui/PageWatch.ts` to the Layer that `mountIn` returns. The type `Watch` is gone from `ui/sessionApp.ts`, and an app whose phone stories were its only reason to take an `onConnect` drops it.

## 0.11.0 - 2027-01-01

### Added

- `now` and `everySecond` from `ui/now.ts` are the time among the `queries` of a page or a part, and move on while it is open. An app deletes the atom that it wrote for this.
- `queries` of a page or a part takes what `UiAtom.share` made, such as `AtComputer`, `Opening` or `Theme`.

### Changed

- `set` takes any command of Effect UI that needs nobody signed in, so `HtmlCommand.Focus.make({ ref })` needs no `Command.asNoop`.

### Fixed

- A page whose code breaks while it loads tells the host, so it stands among the app's errors. Code that did not come over the network stays out of them, as before.
- a part hears what it is told between its first drawing and the moment it starts to listen.
- a part with something in `queries` that is no query says so in the first line of the error, as a page does.
- The focus stays at the start of a page that has just opened, and no longer jumps to a control further down.

### Breaking

- `AtComputer` from `ui/AtComputer.ts` takes the place of `atComputer` from `ui/atComputer.ts`. A shell that had it among its `subscriptions` writes `reads: { computer: AtComputer }`, takes `computer` from `h.reads` and drops the message and the model for it. A page or a part writes `queries: () => ({ computer: AtComputer })`.

## 0.10.0 - 2027-01-01

### Added

- `atSuccess` from `@shivaedev/client/ui/atSuccess.ts`, among the `subscriptions` of the component around your pages, hears each command that says it worked. A light tap of the phone that stood in your view of a notice goes there.

### Changed

- an Undo that is refused turns its notice into a failure that stays until it is dismissed, and one that worked replaces its notice with what it says. A refused one goes when a newer command about the same thing succeeds.

### Fixed

- a fourth notice no longer leaves the oldest one on the screen with buttons that do nothing.
- with a mouse, somebody can select and copy the words of a notice. Before, the notice followed the mouse and closed.
- when a notice with a button goes, the focus moves to the next notice or back to where it was.
- Enter held down on Dismiss no longer presses what gets the focus after it.
- a screen reader says it when a Retry or an Undo fails a second time.

### Breaking

- `sessionApp` draws failures, loading and notices with `kit`, so an app needs `@import "@shivaedev/kit/kit.css";` in its CSS. Delete `failure: (h, { message, ...failed }) => Failure(h, message, failed)` and `loading: (h) => Loading(h)`. A `failure` or `loading` that draws something else stays. Without them, a page that loads says "Loading…" in place of "Opening…", and Retry stands beside the `role="alert"` and no longer in it, which a story may look for.
- the `notices` of `sessionApp` are gone, with `noticeView.ts`. Delete them and your copy of `noticeCard.ts`. What the class in `place` did goes into your CSS as `.kit-notices`, and what your view looked like as `.kit-notices > .kit-notice`. A notice is a `[role="dialog"]` itself, so CSS that looks for an open dialog asks for `[role="dialog"]:not(.kit-notice)`. `notices.words` is now `failureWords` of `sessionApp`.

## 0.9.0 - 2027-01-01

### Added

- The `view` of `notices` gets the `id` of its notice, for a component in it that needs a `key`, such as one that taps once per notice.

### Fixed

- `coming` and `sending` count a command that a function of your own led to with another `send`. Until now they saw only the function, so what somebody added that way stood in the list only once the server had it.
- in Safari up to 26.5 a notice no longer covers the whole screen when the class in `notices.place` makes a grid.
- A `part` without a `contract` no longer names a contract among its requirements, so a page that connects to no server can show it without a cast.

## 0.8.1 - 2027-01-01

### Fixed

- `startGuest()` no longer asks the server when somebody is signed in already. An app that calls it before every save used up the five guests that one address may start in an hour, and then the save failed.

## 0.8.0 - 2027-01-01

### Added

- `startGuest()` from `@shivaedev/client/ui/startGuest.ts` makes a visitor a guest, and what runs after it is sent as that guest. A React screen runs `auth.actions.startGuest`. Delete your own Better Auth client with `anonymousClient()`, and the reload or new connection after it.
- On Effect UI, `page(path, { linkPreview: { title, description } })` gives a shared link its own words, also behind an address with a parameter such as `/join/:code`. `prerenderApp(app, { picture })` draws the picture of each shared link.

### Fixed

- On Effect UI, a slow computer no longer tells somebody that what they have just deleted is gone.
- A link in a `Dialog` that a part opened by the address leads where it says. The `goTo` in the dialog's `onClose` took the reader back to the page before.
- A page whose `starts` leads on with `goTo` does so each time somebody opens it. After the first time it stayed where it was when the answers were already there.
- A page with `prerendered: true` stays open, with what somebody typed, when they sign in or become a guest on it. It was made anew.
- A page from before a deployment says so when it cannot read a list any more. Until now it said that there was no connection.
- Signing out leads to the sign-in page also in an app whose routes redirect `/` to another page. Until now the page stayed empty.

## 0.7.0 - 2027-01-01

### Fixed

- A page with `prerendered: true` may have live parts. A query in `asResult` and the session of `auth` stopped the build, and are an `Initial` in the finished page now.
- A page of Effect UI that starts again after a failed start records each trace once.
- A page with `prerendered: true`, and a page for visitors that shares its address with one for people, stays on the screen until the app knows the person. It was gone for a moment, and the browser jumped to the top.

### Breaking

- `makeAuth` sends the time zone and the language by itself and takes no `plugins`. Delete `plugins: [preferencesPlugin()]`.

## 0.6.0 - 2027-01-01

### Added

- `part("Statistics", { …, who: ReadStatistics })` is a part for only some people. Everybody else gets nothing there, and nothing is read for them. The view of a page or a part may return a list.
- Parts of a page can keep words for the person who is signed in with Effect's `KeyValueStore`. They go when the person signs out and after seven days, like the drafts of a form.
- On Effect UI, `state` is what a page or a part remembers, `set({ open: true })` changes it, and `starts` runs a command once the answers are there. Somebody who comes back to the page finds it as they left it.
- `sending(command, input)` and `coming(command)` in a view tell what is on its way until the queries show it, so a row leaves or appears at once and comes back by itself when the server refuses.
- `send` takes a function that returns an Effect, `about` lets a later answer take the place of one that failed, and `rested(query)` asks once somebody has stopped typing.
- `tell("invitation", notice)` puts a notice there that no command caused, and takes it back with `null`.
- A list of queries has a list of answers, and an atom without an `AsyncResult` gives its value.
- `missing` of a page may be a function of its address.
- One of the `parts` of `sessionApp` may draw something `beside` every page or `besideCrash`, and an app that does not name a contract which its parts need does not compile.
- When a button goes away with its own press, the focus goes to what stood beside it.
- `send(command)` needs no input for a command that takes nothing.

### Changed

- On Effect UI, a refusal stands below the control that was pressed. What could not be sent without a connection shares one notice, whose Retry sends all of it.
- `send` and `sends` need no `failures` for a rejection of a field, such as one made with `fieldRejection`. A button shows its words in the corner of the page.
- The page for a provider's refusal comes from the address of the page itself, so it is right in an installed iPhone app too.

### Fixed

- The same for pages on Effect UI.
- A page of your own for visitors may draw account's `ProviderButton` or send an action of the auth, such as `signIn`. TypeScript asked for `who: "signedIn"` there.
- A phone still gets notifications after a sign-out that failed.
- A screen reader hears the corner with the notices as "Notices", so it is not mistaken for the settings of the notifications. A story kit that reads it by `[aria-label=Notifications]` reads `[aria-label=Notices]` now.
- Somebody who deletes what a page shows no longer reads "not found" in the corner while the next page is on its way. When somebody else deletes it, they still read it.
- The first page that somebody opens says after four seconds that nothing comes, as every later page does. Where the server could not be reached, it said "Loading…" for good.

### Breaking

- `queryView({ name: "Count", queries, view })` is `part("Count", { queries, view })`. Name its props in `props: { bookId: Schema.Int }`, and draw it with `Count(h, { bookId })` in place of `Count(h, { props: { bookId } })`, or with `Count(h)`. With other props it shows nothing of the last answer until the next one is there. What somebody types into a search goes into `state`, where the last answer stays.
- `contractView("Greetings", Hello, (h, api) => …)` is `part("Greetings", { contract: Hello, view: (h, { api }) => … })`.
- `failures` of a query or a command is `rejections`, each with the words alone: ``{ NoteLocked: ({ owner }) => `Ask ${owner}.` }``. A rejection of your own needs no entry any more, because its own message is shown.
- `live(query)` is gone. Name the query in `queries`, inside `asResult` where the view says itself what it shows until the answer is there.
- `sends(command)` is gone. Give a control `runs: send(command, input)`, and in the `update` of a component write `$.run(send(command, input).pipe(Command.match({ onFailure, onSuccess })))`.
- The action of a notice is `{ label: "Undo", runs: send(command, input) }` in place of `run: command.run(input)`.
- A module that acts for somebody else has no operations of its own on Effect UI. Write `api.diary.mine` or `api.diary.of(person)`.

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
