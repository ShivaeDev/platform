# Changelog

## 0.110.3 - 2027-01-02

### Changed

- Update `@shivaedev/client` from 0.14.0 to 0.14.1.
- Update `@shivaedev/contract` from 0.92.3 to 0.92.4.
- Update `@shivaedev/form` from 0.38.0 to 0.39.0.
- Update `@shivaedev/identity` from 0.92.1 to 0.92.2.
- Update `@shivaedev/kit` from 0.10.1 to 0.10.2.

## 0.110.2 - 2027-01-02

### Changed

- Update `@shivaedev/access` from 0.11.2 to 0.11.3.
- Update `@shivaedev/client` from 0.13.1 to 0.14.0.
- Update `@shivaedev/contract` from 0.92.2 to 0.92.3.
- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.
- Update `@shivaedev/form` from 0.37.0 to 0.38.0.
- Update `@shivaedev/identity` from 0.92.0 to 0.92.1.
- Update `@shivaedev/kit` from 0.10.0 to 0.10.1.

## 0.110.1 - 2027-01-02

### Changed

- The button beside what failed says "Try again" where it said "Retry". The form for a new password says that it also disconnects the person's programs.

## 0.110.0 - 2027-01-01

### Changed

- The page behind a confirmation link asks for the sign-in where it is needed.

## 0.109.7 - 2027-01-01

### Changed

- Update `@shivaedev/access` from 0.11.1 to 0.11.2.
- Update `@shivaedev/client` from 0.11.0 to 0.12.0.
- Update `@shivaedev/contract` from 0.91.1 to 0.92.0.
- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.
- Update `@shivaedev/form` from 0.36.2 to 0.36.3.
- Update `@shivaedev/identity` from 0.89.1 to 0.90.0.
- Update `@shivaedev/kit` from 0.8.1 to 0.9.0.

## 0.109.6 - 2027-01-01

### Changed

- its `tailwind.css` leaves the `computer:` variant to the one of `admin`. Whoever imports it by hand imports both.

## 0.109.5 - 2027-01-01

### Changed

- The download says "Everything that goes with your account, as one file", because what a group keeps is not in it.

## 0.109.4 - 2027-01-01

### Changed

- Update `@shivaedev/access` from 0.11.0 to 0.11.1.
- Update `@shivaedev/client` from 0.8.1 to 0.9.0.
- Update `@shivaedev/contract` from 0.90.0 to 0.90.1.
- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.
- Update `@shivaedev/form` from 0.35.1 to 0.36.0.
- Update `@shivaedev/identity` from 0.88.0 to 0.88.1.

## 0.109.3 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.8.0 to 0.8.1.
- Update `@shivaedev/contract` from 0.89.1 to 0.90.0.
- Update `@shivaedev/form` from 0.35.0 to 0.35.1.
- Update `@shivaedev/identity` from 0.87.1 to 0.88.0.

## 0.109.2 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.7.0 to 0.8.0.
- Update `@shivaedev/contract` from 0.89.0 to 0.89.1.
- Update `@shivaedev/form` from 0.34.1 to 0.35.0.
- Update `@shivaedev/identity` from 0.87.0 to 0.87.1.

## 0.109.1 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.6.0 to 0.7.0.
- Update `@shivaedev/contract` from 0.88.0 to 0.89.0.
- Update `@shivaedev/form` from 0.34.0 to 0.34.1.
- Update `@shivaedev/identity` from 0.86.0 to 0.87.0.

## 0.109.0 - 2027-01-01

### Added

- The buttons for Google show in the installed app too.

### Fixed

- An open page of a coach, or of anybody who acts for somebody else, shows the refusal in place of the data once their access has ended. Before, it kept the last answer.
- What one person did last does not go along with the feedback of the next person at the same browser.
- A phone still gets notifications after a sign-out that failed.

## 0.108.2 - 2026-12-31

### Changed

- Update `@shivaedev/client` from 0.4.0 to 0.5.0.
- Update `@shivaedev/contract` from 0.86.1 to 0.87.0.
- Update `@shivaedev/form` from 0.33.1 to 0.33.2.
- Update `@shivaedev/identity` from 0.85.0 to 0.85.1.

## 0.108.1 - 2026-12-31

### Fixed

- The account page offers a first password only where the server mails the link for it.

## 0.108.0 - 2026-12-31

### Fixed

- The page of `confirmEmailPage` says that a link is for another account than the one that is signed in.

### Breaking

- `COMPUTER` moved from `client/useComputer.ts` to `@shivaedev/client/computer.ts`. `useComputer` stays where it is.

## 0.107.0 - 2026-12-31

### Changed

- When the session is asked for again, the page opens its new connection once, not once for each contract.

### Breaking

- `useBrowserErrors` moved from `react/client/adapters/useBrowserErrors.ts` to `react/client/useBrowserErrors.ts`, and `reportBrowserError` to `client/adapters/browserErrors.ts`. Change the imports.
- The types of the `failures` option moved from `client/failures.ts` to `@shivaedev/client/failureChoices.ts`, where Effect UI reads them too.

## 0.106.0 - 2026-12-31

### Fixed

- When the browser refuses to copy, `useCopy` shows the notice "Could not copy. Select the text and copy it yourself." Before, it showed nothing. `copy.cause` holds a `CopyRefused` in place of an `UnknownError`.

### Breaking

- What needs no React moved to `@shivaedev/client`. Add the package and change the imports: `react/client/<file>.ts` becomes `client/<file>.ts` for `AccountCommands`, `adapters/browserTracing`, `adapters/makeAuth`, `authAction`, `authSession`, `boundOperation`, `deviceStorage`, `hostOrigin`, `pageHidden`, `showTheme` and `unexpectedFailure`, and `react/<file>.ts` becomes `client/<file>.ts` for `AtomServices`, `can`, `returnPath` and `signInSearch`. The `client` that `makeAuth` returns has no `useSession` any more; read `session.atom`.

## 0.105.6 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.81.0 to 0.82.0.

## 0.105.5 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.5 to 0.10.6.
- Update `@shivaedev/contract` from 0.84.2 to 0.84.3.
- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.
- Update `@shivaedev/form` from 0.31.2 to 0.31.3.
- Update `@shivaedev/identity` from 0.80.1 to 0.81.0.

## 0.105.4 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.80.0 to 0.80.1.

## 0.105.3 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.1 to 0.80.0.

## 0.105.2 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.0 to 0.79.1.

## 0.105.1 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.4 to 0.10.5.
- Update `@shivaedev/contract` from 0.84.1 to 0.84.2.
- Update `@shivaedev/errors` from 0.26.0 to 0.26.1.
- Update `@shivaedev/form` from 0.31.1 to 0.31.2.
- Update `@shivaedev/identity` from 0.78.1 to 0.79.0.

## 0.105.0 - 2026-12-31

### Added

- `useCopy()` from `@shivaedev/react/client/useCopy.ts` copies a text to the clipboard and says whether it worked, for one button. Delete your own `navigator.clipboard.writeText` adapter.

## 0.104.1 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.83.0 to 0.84.0.
- Update `@shivaedev/identity` from 0.77.1 to 0.78.0.

## 0.104.0 - 2026-12-31

### Added

- `SettingsChoice` from `@shivaedev/react/client/settingsRows.ts` is the row for a setting with a few values.

## 0.103.3 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.3 to 0.10.4.
- Update `@shivaedev/contract` from 0.82.0 to 0.83.0.
- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.
- Update `@shivaedev/form` from 0.31.0 to 0.31.1.
- Update `@shivaedev/identity` from 0.77.0 to 0.77.1.

## 0.103.2 - 2026-12-28

### Changed

- Update `@shivaedev/identity` from 0.76.2 to 0.77.0.

## 0.103.1 - 2026-12-26

### Changed

- Update `@shivaedev/identity` from 0.76.1 to 0.76.2.

## 0.103.0 - 2026-12-26

### Added

- Keep any file with a form's text, such as a voice recording, with `useAttachments` and the option `attachments` of `useCreate` and `useEditor`.

### Breaking

- `submission` moved from `@shivaedev/react/submission.ts` to `@shivaedev/react/client/submission.ts`.

## 0.102.1 - 2026-12-25

### Fixed

- A page whose `<h1>` comes with its data gives it the keyboard and the screen reader once it is there, where before the focus stayed on nothing and the screen reader said nothing. Somebody who has moved on to a field or a button by then is left alone.

## 0.102.0 - 2026-12-25

### Fixed

- A screen reader now says which page opened when the link that led there stays on screen, as in a menu. Before, it said nothing. An app that announces its pages itself can remove that.
- After the right password the sign-in form stays busy until the person's own page is there. Before, its button was back for a round trip, as if nothing had happened.
- After a sign-out the signed-out page is there at once. Before, the app asked the server again who is signed in, and the screen was empty for that round trip, or for as long as the server did not answer.

### Breaking

- `useNow` takes a question about the time in place of an interval and answers it: `useNow((now) => logicalDay(new Date(now), timeZone))`. It asks every minute and renders only when the answer has changed, so a page that needs the day renders at midnight and no longer every minute. Move what you compute from `now` into the function. An answer that is an array or an object counts as changed when its content differs. A running clock passes `"1 second"` as the second argument: `useNow((now) => Math.floor((now - startedAt) / 1000), "1 second")`.
- `signIn` and `signUp` of `makeAuth` read the new session themselves before they answer. Remove the `useSessionRecheck()` that your sign-in and sign-up pages call afterwards. `run` of the two now needs `AtomRegistry`, which every hook of this package gives. An app that calls `accountClient` itself keeps the recheck.
- `AuthSession` has an `end` next to `refresh`: it makes the app signed out without asking the server. `authSession` and `makeAuth` give it. A test that builds the `session` of `SessionApp` by hand adds `end: Effect.succeed(null)`.

## 0.101.0 - 2026-12-25

### Added

- `settingsRows.ts` has the rows of `AccountSection` and a row with a switch for the settings of other packages.
- `useTypedEmail()` starts the email field of a signed-out page with the address that the page before it passed along in `state={{ typedEmail }}` of its link. The address never stands in the address bar.

## 0.100.0 - 2026-12-25

### Added

- `useArrived` names the rows that came into a list while it is open, and the class `animate-arrived` lights them up for a moment.
- `useFailureWords(cause)` from `@shivaedev/react/client/useFailureWords.ts` gives the words for a failure that you show in place, such as one of a call with `silent: true`. They are the words that the notice would have had. It returns nothing while there is no failure, and nothing for what a form already says beside an input. It replaces `useFailureLayout()({ cause, retry: undefined, retrying: false }).message`.

### Changed

- The notice for a new version also offers an update from the store with Update and, once it is downloaded, Restart.
- `QueryView` offers no Retry beside a failure that a second read cannot change, such as a `NotFound`. Pages and notices already left it out.
- An action whose `run` takes no input starts with `dispatch()`. It asked for `dispatch(undefined)`.

### Breaking

- `queryRoute(…)` no longer returns `useRetry`. A route without an `errorComponent` of its own shows Retry already. In an `errorComponent`, call `registry.refresh(query)` and then `router.invalidate()`.

## 0.99.0 - 2026-12-25

### Breaking

- `screenPending` moved to `@shivaedev/test-story/client/screenPending.ts`. Import it from there; it is called as before.

## 0.98.0 - 2026-12-25

### Added

- `confirmEmailPage({ frame })` from `@shivaedev/react/client/confirmEmailPage.ts` is a ready page at `/confirm-email` for every confirmation link. It confirms the address, goes on to the page the link names with the notice "Email confirmed", and says what to do when a link is spent, a change needs a second link or the server does not answer.

## 0.97.0 - 2026-12-25

### Added

- `useEditor` takes a record that is already on the screen, such as one row of a list: `useEditor(client.editItem, { fixed: { itemId: item.id }, row: item })`. Its `form` is there at once, and `fixed` names the record. Delete an atom that you derived from a list only to open one item of it.

### Fixed

- `useEditor` with a query goes by `fixed` too. Text half typed for one item of a list appeared in the form of another item when both forms read the same list, and a save changed the wrong one. A `fixed` that changes now starts a new form, so a version that changes meanwhile belongs in `input`.

### Breaking

- The type `EditorOptions` no longer holds `query`, so it loses the type parameters of the query's row and its error: write `EditorOptions<Fields, Saved, Services>`. Calls of `useEditor` stay as they are.

## 0.96.0 - 2026-12-24

### Added

- `useInvited()` from `@shivaedev/react/client/useInvited.ts` says on the sign-in and the sign-up page whether somebody came there with an invitation.

### Fixed

- `useNow` returns the time of the render. It returned the time of the last tick, so what was saved since then seemed to lie in the future.
- In an app whose pages scroll in a box of the shell, a page opens at its top instead of as far down as the last one was, and going back finds the place somebody left. Delete a scroll reset of your own.

## 0.95.0 - 2026-12-24

### Added

- `useComputer()` from `client/useComputer.ts` says whether somebody sits at a computer, which is a window of at least 1024 px with a mouse, and the `computer:` classes apply there. An app on `@shivaedev/build` has the classes without an import, and can delete its own hook and `@custom-variant`.

## 0.94.1 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.0 to 0.72.1.

## 0.94.0 - 2026-12-24

### Added

- `useBack(fallback)` is what the back button of a page calls: it returns to the page before, or calls `fallback` when somebody opened this page from a link.

## 0.93.2 - 2026-12-24

### Changed

- The "Page not found" page says that the address may be old or that the account cannot open the page, so an app needs no page of its own for a refused one.

## 0.93.1 - 2026-12-24

### Changed

- The fields of the account page stay quiet when somebody only passes through them.

### Fixed

- The account page no longer shows an empty "Ways to sign in" group in an app that offers neither a password change nor another provider.
- A phone story no longer leaves the app's tracing to the stories after it, which failed at random with "This story fetched" or "document is not defined".

## 0.93.0 - 2026-12-24

### Added

- The notice of a command that failed because the connection was lost or the server was down offers Retry, which sends the same input again. It stays while the command works with another input, and goes once its own input has an answer.
- A client module can name `beforeSignOut`, which `useSignOut` runs while the person is still signed in.

## 0.92.0 - 2026-12-24

### Added

- `startWithRetry` from `@shivaedev/react/client/startWithRetry.ts` runs an app whose start can fail, such as `startNative`. After a failure it shows a screen with Try again and starts the app again, so an app needs no loop and no failure screen of its own. It takes your own screen as its second argument.
- `SignInWays` from `@shivaedev/react/client/SignInWays.ts` shows the providers on the sign-in page and says which way was used last in this browser.
- The account page lists the ways to sign in, adds and removes a Google account, and sends somebody without a password a link to set one.

### Changed

- An address that does not exist shows "Page not found", one sentence and a button to the start page. Delete your own `notFound` page if it says no more.
- Going back in the browser closes an open dialog or sheet first and stays on the page, as the Android app does. It left the page behind the sheet. A dialog that closes on Escape needs no change.

### Fixed

- Pages that show the person's name or address from `session()` show the new one as soon as the session has been checked. Before, the old one stayed until the next navigation.

## 0.91.0 - 2026-12-24

### Added

- The account page is ready. `AccountSection` from `@shivaedev/react/client/AccountSection.ts` changes the name, the email address and the password. `DataSection` from `@shivaedev/react/client/DataSection.ts` gives people a file with everything that is theirs and deletes their account. A guest sees neither, only what the app gives as `forGuest`. Both need the `Account` module of `@shivaedev/identity` on the server.
- `makeAuth()` from `@shivaedev/react/client/adapters/makeAuth.ts` makes the session, the account actions and Better Auth's client in one call. It takes `plugins`, the `credential` of an installed app and, for a story, a `fetch`. Delete `src/client/adapters/auth.ts` and import `makeAuth`, `Auth` and `AuthActions` from there; `Register.session` is `RememberedSession` from `@shivaedev/identity/client/SessionMemory.ts`. An app with a sign-in of its own, such as GitHub, keeps that action and takes `client` and `session` from the call.
- `title` in a route's `staticData` names the page in the browser tab and the history too, with the app's name from `index.html` behind it, such as "Note · Notes". A title in the route's `head` still shows as you write it.
- A new page puts the keyboard and the screen reader at its `<h1>`, unless something on it already has the focus.
- After a save or an action, the button that was disabled meanwhile has the focus again, and a refused form puts the person into the first field with `aria-invalid`.
- `useCreate` and `useEditor` take `keepText: true`, for a form that people leave half written on purpose, such as a chat message. What was typed is there again when they come back.
- Pages with `staticData: { signedOut: true }`, such as sign-up and sign-in, are written as HTML by the build and show before the app has started. What a visitor types stays when the app starts.

### Changed

- A notice with the same words and the same kind replaces the one before it, so pressing a button again after a refusal no longer piles up cards. Notices that offer an action, such as Undo, each stay.
- A notice with `expiresIn` no longer goes while the pointer or the keyboard's focus is on the notices. Its time starts again.
- A page starts to load when somebody points at its link or touches it, not only when they let go, so it opens sooner. Links nobody points at load nothing. A `beforeLoad` or a loader that does more than read, throw or redirect now also does it for a link that is only pointed at; move that into the page.

### Fixed

- Someone who presses several buttons of one `useAction` quickly, such as ticking three entries of a list while the connection is away, gets all of them saved. Only the last one was, without a word.
- When one of several presses fails, its notice stays when another one that was already running succeeds.

### Breaking

- `useAction` has no `concurrent` option any more, because every press now runs to its answer. Delete `concurrent: true`. Where a second press must not count, or must not overtake the first, such as a control that saves its whole state at each change, disable the control while the action is `pending`.
- Text in a form of `useCreate` or `useEditor` goes when the person leaves the form without saving: they close its sheet, open another page or another record. Until now it came back when they opened the form again, and one press on Save could store what they had given up. Text still survives a reload, a closed tab, a crashed page and a refused save.
  - Delete what the app wrote for this, such as a hook that calls `revert` when a sheet closes, and `revert` on a Cancel button that also takes the form off the screen. A form that stays on the page while its dialog is closed still needs its `revert`, or moves into the dialog.
  - Add `keepText: true` to the forms that should wait for their writer, such as a message, a note or an editor on a page of its own. Go through them before you update, because without it a click on another page now discards what was typed there.
- A visitor who opens a route with `invitation: true` goes to `/sign-up` instead of `/sign-in`, if the app has that route. Let `/sign-up` keep `returnTo` in its search, as `/sign-in` does. A component of a page for visitors now also renders in the build, and so does its `validateSearch`: read `window` only in an effect or an event, and give `returnPath` `hostOrigin()` as its page.

## 0.90.1 - 2026-12-24

### Changed

- Update `@shivaedev/contract` from 0.77.0 to 0.77.1.
- Update `@shivaedev/identity` from 0.68.0 to 0.69.0.

## 0.90.0 - 2026-12-24

### Added

- A notice can say what it is about. The offer of a new version has `about: "newVersion"`, so a `render` of your own can show it differently without comparing its words. You can set `about` on your own notices too.

## 0.89.1 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.67.1 to 0.68.0.

## 0.89.0 - 2026-12-24

### Added

- Mark a route `staticData: { invitation: true }`, and its links show the fixed title, description and picture of its `head` in a chat.
- Pass `picture` to `prerenderPages` to draw the pictures with a component of your own.
- a module's `crashed` component shows under a page that failed, for signed-in people, and gets the request id that the error log has for this failure.

### Changed

- the message of a page that failed stands higher, so what a module shows under it fits on a phone.

### Breaking

- Remove `image` from `prerenderPages`. Delete it, and each page gets a picture of its own; for a picture you already have, give the route an `og:image` with its whole address.

## 0.88.1 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.66.0 to 0.67.0.

## 0.88.0 - 2026-12-23

### Fixed

- `useCreate` and `useEditor` no longer ask for a `fixed` value when a form leaves out a key that is optional in the command's payload, such as `callbackURL` when somebody signs up.
- `onClick={signOut.dispatch}` type-checks again with the state of `useSignOut()`.

### Breaking

- `SessionBoundary` is only a part of `SessionApp` now and takes what `SessionApp` gives it: `identify`, a plain function as `recheck` and a client of your own are gone, and so is the type `SessionBoundaryProps`. An app opens `SessionApp`. A test that rendered `SessionBoundary` renders `SessionApp` with its app, auth and session. `useSessionRecheck()` stays where it is.

## 0.87.0 - 2026-12-23

### Added

- a form takes `save` from `useCreate` and `useEditor` as it is: `<form onSubmit={create.save}>`. It keeps the browser from loading the page anew, also while a save is running, so the handler with `event.preventDefault()` around it can go. `save()` without an event works as before.
- `useAuth()` from `@shivaedev/react/client/useAuth.ts` gives a component what your app hands to `SessionApp` as `auth`, such as `signIn` and `signOut`, signed in or not. Its type is the `auth` of your `Register` declaration. Outside the app it throws and says what to do.
- `useClient(Notes)` from `@shivaedev/react/client/useClient.ts` gives a component the typed client of a contract, so no component is handed one. Outside the app's frame, or for a contract that no client module names, it throws and says what to do.
- `<ActingFor subject={accountId}>` from `@shivaedev/react/client/ActingFor.ts` makes everything below it read and write for that account, in every contract with a `delegatedSubject`. It starts everything below afresh when the account changes, so a half-typed form is never saved for the next person.

### Breaking

- `auth` is gone from the route context. A component asks for it instead of taking it as a prop:

  ```tsx
  // before
  component: () => <ForgotPassword auth={root.useRouteContext().auth} />
  // after
  component: ForgotPassword
  // in ForgotPassword
  const request = useCreate(useAuth().requestPasswordReset, { initialValues: { email: "" } });
  ```
- `sessionRouter` takes no `auth` any more. A screen that calls `useAuth()` needs `SessionApp` around it.
- `useSignOut()` takes nothing. It signs out with the `auth` that your app gives to `SessionApp`:

  ```tsx
  // before
  const signOut = useSignOut(auth.signOut);
  // after
  const signOut = useSignOut();
  ```
- a component asks for its client instead of taking it as a prop:

  ```tsx
  // before
  function NoteList({ client }: { readonly client: ContractClient<typeof Notes> }) {
  	const notes = useQuery(client.list.query());

  // after
  function NoteList() {
  	const notes = useQuery(useClient(Notes).list.query());
  ```

  `clientModule` still hands its clients to loaders and `warm`. Replace `forSubject(client, id)` in a component with `<ActingFor subject={id}>` around it. The object that a `ConnectionProvider` gets needs `clientFor`, which every client from `makeClient` and `clientApp` has.

## 0.86.3 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.2 to 0.75.3.
- Update `@shivaedev/identity` from 0.64.2 to 0.64.3.

## 0.86.2 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.1 to 0.75.2.
- Update `@shivaedev/identity` from 0.64.1 to 0.64.2.

## 0.86.1 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.0 to 0.75.1.
- Update `@shivaedev/identity` from 0.64.0 to 0.64.1.

## 0.86.0 - 2026-12-23

### Fixed

- The package brings its `docs` folder, which its README links to.

### Breaking

- Every app now keeps two things in the browser of a signed-in person, so that the next visit opens at once: who they are (id, name, email address, permissions and when the session ends, never the login itself), and the last 100 answers they saw. Anybody who uses the same browser profile can read them. Signing out removes both; a sign-out on another device removes them once the app is online here again. Delete the lines that turned this on: `persist` from `SessionApp` and `SessionBoundary`, `remember` from `authSession`, your `deviceStorage` Layer, and the `session.signOut(…)` around the sign-out request, which leaves `Atom.fn<void>()(() => account.signOut.run({}))`. An app with a `SessionBoundary` of its own passes it `signOut`.
- The session of `authSession` has the user's `id`, `name`, `email`, `emailVerified` and `permissions`, and the session's `id` and `expiresAt`. Read any other field with a query. A test that makes a session by hand gives these fields. A test that wants a storage of its own puts a Layer into the atom `deviceStorage` of `@shivaedev/react/client/deviceStorage.ts`. Drafts always stay in the browser.

## 0.85.1 - 2026-12-23

### Fixed

- a person whose session ended elsewhere, or who has just reset their password, gets the sign-in page when they open `/sign-in`. In an app with a public home page they landed on that page first and had to open sign-in a second time.

## 0.85.0 - 2026-12-23

### Added

- a page that is open while the app is deployed says "A new version is ready." with Reload, in every app that has a `NoticeHost`. An unexpected failure on such a page says that the page is out of date and offers Reload instead of Retry. In an installed app the same notice offers Restart, or the store.
- `loadFailure` and `queryFailure` receive `action`, the word for the button that calls `retry`, and `kind` of an `UnexpectedFailure` can be `"outdated"`.
- `startClient(<App />)` from `@shivaedev/react/client/start.ts` starts the page, on the web and on a phone. It finds `#root`, keeps the markup that the build wrote into it, and sends the page's traces to the host. A second call, as after a failed start on a phone, replaces what the first one showed. `startClient(<App />, { serviceName: "notes-web" })` names the page in them; without it the name is `browser`. Delete your own `createRoot`, `hydrateRoot` and `RegistryProvider`, and the line `Atom.runtime.addGlobalLayer(browserTracing())`.

### Changed

- when the server answers 404 for browser traces, the page pauses its traces for a minute and tries again, as after any other refusal. It no longer logs a warning and stops.
- a `NoticeHost` inside another `NoticeHost` no longer stops the app. Mount one, as `notices` of `SessionApp`. With two, a notice shows in the host nearest to the command.

### Fixed

- a command that crashes in the browser is now reported to the server, as a query and a page that crash already are. This includes a command with `silent: true`. A crash on the server is reported by the browser too.
- an action of a notice, such as Undo, runs to its answer. Before, it was stopped without a word when the time of the notice ended or when the person dismissed the notice. The notice now stays while its action runs, and its `expiresIn` starts again with the answer. Signing out still stops the action.
- a page that is open while the person gets a new session, such as after a new password, goes on without a reload. Before, the page kept its old connection: every save was refused, changes made elsewhere did not arrive, and the next click showed the sign-in page. Now, when the server refuses a call and the session check still finds the same person, the client opens a new connection. The page they clicked opens, open lists update by themselves, and a refused save keeps what they wrote and works when they press Save again. The sign-in page shows once the session has ended, or when the server refuses the page a second time.
- text that somebody typed for one person no longer comes back in the same form for another person. `useCreate` and `useEditor` now keep the text of each subject of `forSubject` apart. Text that was kept for a subject before this version does not come back.

### Breaking

- `clientModule` takes no third argument, and `ModuleExtensions` is gone. Remove `{ admin: [...] }` from your client modules, and delete a client module that did nothing else.
- `ClientAppOptions` is gone. Use `ClientOptions` from `@shivaedev/contract/ClientOptions.ts`.
- `deployUpdate` is gone. Delete it with the banner that you drew from it and the version that your build put into the page.
- The `signOut` that an app registers as part of its `auth` is an `Atom.AtomResultFn<void, …>`, as `Atom.fn<void>()` makes it, and the `session` in a registered session is an object with an `id` when it is there.
- `queryRoute` takes no `redirects`. A signed-out person goes to the sign-in page of the app on every route.
- `NoticeDescriptor` and `NoticeFeedback` come from `@shivaedev/react/noticeTypes.ts` and no longer take a message type.
- `permissionGuard` is one function that takes `session`, `signedOut`, `location` and `matches` together. Write `permissionGuard({ location, matches, session, signedOut })` instead of `permissionGuard({ session, signedOut })({ location, matches })`.
- `SessionApp` takes the whole `authSession` as `session={auth.session}`, and `recheck` is gone. Delete the `useQuery(auth.session.atom)` and the screen you showed when the check failed; `SessionApp` shows `loadFailure` there, which receives `retry`.
- `SessionApp` reports the errors that nothing caught. Delete your `useBrowserErrors()` above it, or each error is reported twice.

## 0.84.0 - 2026-12-23

### Added

- `useEditor` and `useCreate` take `onSuccess`, which means the same as in `useAction`, and `input`, which makes the payload once for each press.
- `run` can be written inline in `useAction` and `usePendingCommand`, as in `useCreate` and `useEditor`. Drop the `useCallback` or `useMemo` around it.
- every command given to `useAction` or `usePendingCommand`, and the action of a notice, starts a trace of its own named `ui.action`, so the calls it makes are found together.
- `NoticeHost` takes `className`, for the one element that holds every notice.
- When `useEditor` opens with text from before, the `NoticeHost` says so once, and "Start over" brings back the saved values. `useCreate` says nothing.

### Changed

- `hostOrigin()` also answers while a build renders pages, with `http://localhost`. An app's `makeAuth` can give it to `createAuthClient` as `baseURL` in the browser, in an installed app and in the build, and lose its `baseUrl` argument.
- a control that shows another command than before keeps the last answer of the hook until the next press, and a new press interrupts the one before it. Give the control a `key` when it stands for another record.
- the warning of `browserTracing` on a server without the trace route no longer names an option to turn on.

### Fixed

- the address stays as it was written while no value in it changes, so a signed link still works after the app has opened it.
- a notice that the data of a page is gone goes when the page is left, as the notices with Retry do. Deleting the row that is open no longer leaves that notice behind on the next page.

### Breaking

- Signing out removes everything a person typed into a form, also what they typed before the last page load. So does a page that finds nobody, or somebody else, signed in.
- `SessionBoundary` and `SessionApp` keep drafts in the browser by themselves, so delete the `draftPersistence` setup. `maxAgeMs` and `maxBytes` are gone; a draft lives for seven days and holds up to 256 KiB, without the fields that do not fit.
- Every form of `useEditor` and `useCreate` keeps what a signed-in person typed over a reload, without an option. Delete `persistedDraft` from every call. Then ask one question for each form: does it stand for one record? If so, put the id of that record into `fixed`, or the text begun for one record shows up in the form of another.
- An operation made by hand for `useEditor` or `useCreate` needs a `name`, under which the text is kept. `{ ...client.save, run }` has the name of its command already.
- `fixed` says what the form is for, and the new `input` adds what is made at the moment of saving. Move ids and versions that a wrapped `run` made into `input`.
- `clientCrypto` is gone. Provide `SecureRandom.layerWebCrypto` and `Digest.layerWebCrypto` from `effect/crypto`.
- `useNow`, `useDebouncedValue`, `useDelay` and `useClock` read the clock of the app's connection and take no runtime. Remove the last argument. Outside `SessionApp`, render them under a `ConnectionProvider`.
- `actionTrace` is gone. Pass its Effect to `useAction` as `{ run, runtime }`.
- `NoticeHost` shows all notices in one element at the end of the page and no longer below its children, so a notice from inside an open sheet stands above it and notices do not cover each other. Give that element its place with `className`, and delete a portal, a fixed column or a position of a single card of your own. A test that reads notices with `view.container.querySelector(…)` reads them from `document` instead; `screenDriver` finds their buttons by itself.
- the page of another record is a new page. When a path parameter changes, as from `/notes/1` to `/notes/2`, `SessionApp` mounts the page anew, so an open panel, a waiting button or typed words of the first record do not show on the second. Delete a `key` made from a path parameter on a page. A layout route stays while only its children's parameters change, and a change of the search mounts nothing anew.
- `parseSearch` and `stringifySearch` are gone from `SessionApp` and `sessionRouter`. Remove them and the module they came from. The router reads the address as TanStack does, so a value of digits alone, such as `?token=2012`, is a number for an app that passed a parser of its own that read text. Search your client code for `validateSearch` and turn such a value into text where the page wants text: `typeof search.token === "string"` drops it.

## 0.83.0 - 2026-12-22

### Added

- `queryFailure` and `queryLoading` beside `loadFailure` are what every `QueryView` of the app shows while its query has nothing to show, so no place needs `loading` or `failure` for the look alone.
- `useTheme` reads and changes the light or dark theme a person chose: `const { choose, theme } = useTheme()`. Every open tab follows, and the browser's bar takes the page's color.

### Changed

- a refresh that fails while a list, a page or an editor shows its data is now a notice with Retry in the app's `NoticeHost`, for every `useQuery` and not only for a route's query. Queries that fail with the same words share one notice, which goes when they answer or their page is left. An app without a `NoticeHost` shows nothing for them, so mount one. `NotFound` offers no Retry, because a deleted row stays gone.
- `useCreate` and `useEditor` place a rejection of a row on that row wherever it moves, by its `id`.
- `useAction` with a `run` written inline in the component fails with React's `Too many re-renders` instead of a message of its own.
- `loadQuery` answers with the data the query already has, and the page updates when a running read ends. An abandoned load no longer renames its error to `AbortError`.
- `browserTracing` sends its last spans when the page becomes hidden, which every browser reports before the page closes, and no longer listens for `pagehide`.

### Fixed

- `QueryView` takes its content away when the person has lost the right to read it. It kept showing it above the failure.
- A refresh that fails shows one notice when several hooks on the page read the same query.
- A page whose query fails is no longer reported to `POST /_platform/errors` as a crash. A page that throws an error of its own is reported as before.

### Breaking

- the `cause` and `refusal` of `useQuery` say why there is nothing to show, and are empty while `data` is there, except for a read the server now refuses the person (`denied`). Search your client code for `.cause` and `.refusal` of a query, and delete each place that shows an error beside data: the notice says it now. A screen that asks for the `cause` first and returns an error page can keep doing so, and a failed refresh no longer replaces its content. `result` still holds every failure. The state of a route's `useQuery()` and of `useLoaderQuery` has no `cause` and no `refusal`, because it always has data.
- `QueryView` shows the content alone once there is data, without "Refreshing…" and without the failure of a refresh below it, inside a `<div aria-busy style="display: contents">`. Its `loading` and `failure` are called only while there is no data. A selector that expects the content as a direct child, such as `section > ul`, or a layout that styles the direct children, such as `space-y-4`, needs a look.
- `useFirstSettled()` and `@shivaedev/react/RouterProvider.ts` are gone. Remove the screen that waited for the hook: a page from `queryRoute` opens with its data, and `QueryView` shows the loading state of every other query. Import `RouterProvider` from `@tanstack/react-router`; it takes the same props. Search for `useFirstSettled` and `react/RouterProvider` to find both.
- `useCreate`, `useEditor` and `submission` no longer take `requiredMessages`, `checks`, `debounce` and `arrayKeys`; the notes for `@shivaedev/form` say what to write instead. `CreateOptions` and `EditorOptions` no longer take the save's error and the runtime's error as type arguments.
- A query route's `useQuery()` and `useLoaderQuery` no longer take `keepPreviousData`. A route already shows its loaded data, so remove the option; `useQuery(atom, { keepPreviousData: true })` stays for a query whose input changes on the page.
- A loader of your own that fails with `Forbidden` shows the failure screen. Throw `notFound()` to answer a refusal as a page that does not exist. Query routes and route permissions do so as before.
- `signInGuard` and `signInAtRoot` are gone. Use `permissionGuard`, which also sends a signed-out visitor to sign in.
- `mountLive` is gone. `SessionApp` and `SessionBoundary` keep the connection open for the whole session. An application with neither calls `useAtomMount(client.runtime)` from `@effect/atom-react` at its root, with the client `makeClient` returned.

## 0.82.0 - 2026-12-22

### Fixed

- A page that crashes again after Retry is reported to `POST /_platform/errors` once per try under React's `StrictMode` too. It was reported several times.
- A save or a command finishes when the person leaves the screen that started it. It used to be cancelled about 400 ms after they left, and nobody told them.
- The notice of such a save or command, a success as well as a failure, appears on the screen the person is on by then. A message for a field of the form they left appears as a notice too.

### Breaking

- `useCreate` and `useEditor` keep the `fields` and `runtime` of their first render. A changed schema used to replace the form and throw away what the person had typed, so a schema built during render replaced it on every render. When the fields themselves must change, give the component a different React `key`. A changed editor `query` still starts a new form.

## 0.81.4 - 2026-12-22

### Changed

- Update `@shivaedev/identity` from 0.58.0 to 0.59.0.

## 0.81.3 - 2026-12-22

### Changed

- Update `@shivaedev/identity` from 0.57.1 to 0.58.0.

## 0.81.2 - 2026-12-22

### Changed

- Update `@shivaedev/contract` from 0.69.2 to 0.70.0.
- Update `@shivaedev/identity` from 0.57.0 to 0.57.1.

## 0.81.1 - 2026-12-22

### Changed

- Update `@shivaedev/access` from 0.8.2 to 0.8.3.
- Update `@shivaedev/contract` from 0.69.1 to 0.69.2.
- Update `@shivaedev/errors` from 0.22.0 to 0.22.1.
- Update `@shivaedev/form` from 0.23.4 to 0.23.5.
- Update `@shivaedev/identity` from 0.56.1 to 0.57.0.

## 0.81.0 - 2026-12-21

### Breaking

- `QueryView` shows a query's defect in place, with the application's failure wording and Retry, instead of throwing it to the route's failure screen. The rest of the page and its unsaved input stay, and the crash is still reported to `POST /_platform/errors`. `prerenderPages` still fails for a marketing page whose query crashes. An app that caught a query's crash in an error boundary around `QueryView` can delete that boundary, or render `query.cause` itself where the crash must replace the page.

## 0.80.1 - 2026-12-21

### Changed

- Update `@shivaedev/identity` from 0.56.0 to 0.56.1.

## 0.80.0 - 2026-12-21

### Added

- Every router `SessionApp` mounts sets `document.title` and `<meta name="description">` from the deepest route whose `head` names them, after each navigation and when a session's routes take over. A route that names neither gets the app's own back.
- `prerenderPages` adds `og:title` and `og:description` from a marketing page's title and description. Its new `image` option, such as `image: "/social.png"` or an http or https address, adds an `og:image` with it to every page; any other value fails with a `PrerenderFailure`.
- `SessionBoundary` takes `keepSignedOut`, which keeps the `signedOut` tree mounted, in the same place, beside a session's subtree until it turns `false`.

### Fixed

- A session remembered on the device no longer breaks the hydration of a prerendered page and shows the page twice. `SessionApp` leaves it out of the render that hydrates, keeps the sent page on screen while the session's routes load, and swaps them in one commit, with no blank frame.

## 0.79.2 - 2026-12-16

### Changed

- Update `@shivaedev/identity` from 0.55.7 to 0.55.8.

## 0.79.1 - 2026-12-15

### Changed

- Update `@shivaedev/contract` from 0.68.0 to 0.69.0.
- Update `@shivaedev/identity` from 0.55.6 to 0.55.7.

## 0.79.0 - 2026-12-15

### Breaking

- `client/adapters/sendErrorReport.ts` and `client/reportCredential.ts` moved to `@shivaedev/contract/adapters/sendErrorReport.ts` and `@shivaedev/contract/reportCredential.ts`. Import them from there; `sendErrorReport` now takes `{ kind, message, stack }` and adds the page's address itself.

## 0.78.1 - 2026-12-14

### Changed

- Update `@shivaedev/identity` from 0.55.4 to 0.55.5.

## 0.78.0 - 2026-12-14

### Fixed

- Signing in on a page with the `capacitor:` scheme, which an installed app has on iOS, returns to the page that asked for the sign-in. It always went to `/`.

### Breaking

- In an installed app, which is a page whose named host is another origin than its own, a signed-out visitor at `/` goes to `/sign-in` instead of to the marketing home. Give a page that explains the app a path of its own, such as `/about`.

## 0.77.0 - 2026-12-14

### Added

- `useBrowserErrors`, `SessionApp`'s route error reports and `browserTracing` send to the named host. Without one they send to the page's own origin, as before.
- Error reports to a named host on another origin carry its credential and no cookie, so a host with `browserErrors.requireSession` records a signed-in page's errors.
- `hostOrigin()` from `@shivaedev/react/client/hostOrigin.ts` returns the named host's origin, or the page's own, for links that leave the app.

## 0.76.0 - 2026-12-14

### Changed

- The default `loadFailure` screen is centred in the page area, with Retry as a full-size button in the app's `--primary` and `--primary-foreground` theme colours, or outlined in the page's text colour without them. The default not-found screen is centred the same way. Neither needs a stylesheet set-up, and their words are unchanged. An app that passed `loadFailure` only to style the default screen can delete it.

### Fixed

- A page that crashes while the app's own `loadFailure` component throws too is now reported, as is the `loadFailure` error.

### Breaking

- An error that the `shell`, `notices` or `loadFailure` component throws while it renders under `SessionApp` or `sessionRouter` no longer reaches a React error boundary around the app. The failure screen shows in place of the whole app, without the shell, and the crash is reported to `POST /_platform/errors` once, and again when it fails again after Retry. Retry, Back and Forward render the app again. When `loadFailure` itself throws, the default failure screen shows in its place. Migration: delete the boundary around `SessionApp`, with its reset, reload and reporting code.
- `FailureMessage` from `client/QueryView.ts` no longer takes a `heading`. Migration: render the heading beside it.

## 0.75.0 - 2026-12-14

### Fixed

- a page that crashes under `SessionApp` is reported to `POST /_platform/errors` once, and again when it crashes after it had rendered, after Retry, its error screen's `reset` or a `queryRoute`'s `useRetry()`. A page that reloads its data while its failure shows no longer sends the same report again.
- a page the server refuses while it is open, or that throws `notFound()`, shows the nearest not-found screen instead of an error, also when the app passes no `notFound` or the page has its own `errorComponent`.

### Breaking

- under `SessionApp` and `sessionRouter`, a page that throws while it renders no longer reaches a React error boundary of the application's own, whether that boundary is around `SessionApp`, inside the `shell` or around an `Outlet` in a layout. The page shows the `loadFailure` screen with Retry inside the shell, and links, Back and Forward lead out of it. A route's `errorComponent` works as before: the nearest one, the page's own or a layout route's above it, receives the error and a `reset` in place of that screen. Migration: delete the boundaries you put around pages, with their reset and reload code. Move what such a boundary showed into `loadFailure`, which now also receives what a page threw as `error`, or, for the pages under one layout, into that layout route's `errorComponent`. Delete error reporting that only such a boundary did. Keep a boundary around `SessionApp` only for errors from the `shell`, `notices` or `loadFailure` components themselves.

## 0.74.1 - 2026-12-13

### Changed

- Update `@shivaedev/access` from 0.8.0 to 0.8.1.
- Update `@shivaedev/contract` from 0.66.2 to 0.66.3.
- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/form` from 0.23.2 to 0.23.3.
- Update `@shivaedev/identity` from 0.55.0 to 0.55.1.

## 0.74.0 - 2026-12-10

### Added

- `clientModule(contracts, connect, extensions)` takes a third argument for parts another package declares by merging into the `ModuleExtensions` interface of `@shivaedev/react/client/module.ts`; the module keeps each part's literal type, and a part no package declared does not compile.

### Breaking

- client modules no longer carry admin pages. The client module's `admin` part, `SessionRouting`'s `adminShell`, the `adminPages` route context, `AdminShellProps`, `AdminNavigation` and `matchAdminPage` are removed. Move each module's `admin.routes` into an `adminScreen(Page, (client) => ({ component, detail }))` beside its views and list the screens in the module's `admin` part, `clientModule(contracts, connect, { admin: [screen] })`, instead of returning `admin` from `connect`. Where the app composes its client, build `adminArea = adminApp({ modules, shell: AdminShell })` from `@shivaedev/admin/client/adminApp.ts` over the client module list, add `adminArea.module` to the list passed to `clientApp`, import `AdminShellProps` and `AdminNavigation` from that module, and delete the app's own `/admin` redirect route. A link into the admin area outside it reads `adminArea.useNavigation()` instead of the `adminPages` context.

## 0.73.0 - 2026-12-09

### Breaking

- `SessionRouting`'s `adminShell` now receives `AdminShellProps` from `@shivaedev/react/client/adminLayoutRoute.ts`: `children` and `pages`, the modules' admin pages the viewer may open, checked against the same permissions the admin guards apply. A shell that read `adminPages` from the root route context and filtered it with `useCan` takes `pages` from its props instead and drops both: `function AdminShell({ children, pages }: AdminShellProps)`.

## 0.72.0 - 2026-12-09

### Breaking

- A client module's admin pages now route under one admin layout route that `SessionApp` builds, so the application's admin shell stays mounted while the viewer moves between admin pages, across modules too. Move each admin page's route from `routes(root)` into `admin: { pages, routes: (layout) => [...] }` with `getParentRoute: () => layout`, drop the admin shell each page rendered around itself, and pass the shell once as `adminShell` beside `shell` in the session routing. A redirect from `/admin` stays in `routes(root)`.

## 0.71.0 - 2026-12-09

### Changed

- `authSession` jitters the waits between failed session checks, so clients that lost the server together ask again at different times. The waits still double from 1 second up to 30 seconds. `deployUpdate` subscribes to the host version again on `backoff` from half a second up to five seconds, where it used to ask every half second, so the open tabs of one deploy no longer ask again in step.

### Fixed

- a `NoticeHost` whose app disposes its atom registry in the same task that unmounts the host closes without throwing "registry is disposed".

### Breaking

- a `NoticeHost` rendered inside another `NoticeHost` throws while it renders, so an app has one host and every notice shows in one place; a page the build prerendered still hydrates under the app's one host. An app that still mounts a host in its `shell` beside the one it passes `SessionApp` as `notices` removes the one in the `shell`.

## 0.70.0 - 2026-12-08

### Added

- `SessionApp` and `sessionRouter` take `notices`, a component that wraps every route around the `shell`, marketing pages included. Mount the application's `NoticeHost` there instead of in the `shell`, so the notice `leaving(effect, { notice })` publishes, such as an account deletion's, shows on a marketing home at `/`. An application that wrapped its marketing layout in a `NoticeHost` of its own only for that notice, as Marginalia's `MarketingLayout` does with `AppNotices`, can drop that wrapper and move its host from the `shell` to `notices`.

### Fixed

- `authSession` now checks an answered session again on every resume signal its runtime's `ResumeSource` reports, so a session the server ended while the app was away, such as through a sign-out on another device, answers signed out when the app comes back. Before, a resume restarted the check only while it had not answered. An application that subscribed to `resumeSignal(runtime)` itself and called the session's `refresh` on each resume can delete that effect.

## 0.69.0 - 2026-12-08

### Added

- `authSession` reads `ResumeSource` from its runtime, so a native shell's provided source makes the session check ask again when the app comes back, together with its live queries, including a check still on the wire. The default source now includes `pageshow`, such as a back-forward cache restore.

### Fixed

- the root route from `sessionRoot` (and so `SessionApp`) now only sends signed-out visitors to sign-in and signed-in viewers off guest pages; each top-level route `sessionRouter` builds gets a `beforeLoad` that throws the not-found result for a missing grant, so the root's shell loader still runs and the not-found page renders inside the shell with its data. A marketing route gets no guard; the first routes under it that are not marketing pages get it instead, so a page that needs a grant under a marketing route still answers not found.

### Breaking

- `SessionRuntime`, the `runtime` option of `authSession` and `rememberedAuthSession`, is now a full `Atom.AtomRuntime<never, unknown>` instead of an object with only `atom`, because the session check reads the runtime's `ResumeSource`; pass an `Atom.runtime(...)` result.
- a page the viewer may not open always answers TanStack's not-found result, so the route renders the root route's `notFoundComponent` (`SessionApp`'s `notFound`) at its URL, or TanStack's default not-found screen when the app names none. This covers a guard's refusal, a loader or component query that fails with `Forbidden` or `QueryReadDenied`, and a session refreshed without the grant. Signed-out visitors still go to sign-in with their return location. Migration: pass your not-found page as `notFound` to `SessionApp`, and move any wording you kept on the forbidden screen there.
- `SessionApp` and `sessionRouter` no longer take `forbidden` or `hidden`, `sessionRoot` no longer takes `hidden`, and `permissionGuard` no longer takes `hidden`. Migration: delete these props and options.
- `Forbidden.ts` is removed. Migration: delete the `Forbidden` import and give the app a `notFound` page instead.
- `PermissionBoundary` no longer takes `fallback`; it supplies `useCan()`, reruns the guards when grants change, and catches nothing. A query hook inside it whose query fails with `Forbidden` now throws TanStack's `notFound()` instead of the `Forbidden`, so the router renders its `notFoundComponent` with no error component in between. Migration: delete `fallback`, give a hand-built router's root a `notFoundComponent`, and delete any `Forbidden` branch in a route's `errorComponent`.
- `PermissionContext` (`@shivaedev/react/PermissionContext.ts`) no longer carries `fallback`; its value is `{ refused, session }`, where `refused()` throws the router's not-found result. Migration: an app that provides the context itself renders `PermissionBoundary` instead.
- `PermissionBoundaryError` is removed. Migration: delete it from `defaultErrorComponent`; a refusal no longer reaches an error component, and a loader of your own throws `notFound()` for a refusal.
- query routes no longer take `redirects.refused`. Migration: delete it from the router context and from `queryRoute(..., { redirects })`; the refused route renders its not-found component at its own URL.
- `@shivaedev/react/client/adapters/usePermissionFailure.ts` moves to `@shivaedev/react/client/usePermissionFailure.ts`. Migration: change the import path; inside `PermissionBoundary` the hook now throws the router's not-found result for a `Forbidden`.

## 0.68.0 - 2026-12-08

### Fixed

- `SessionApp`: a viewer whose session the server ended no longer sees the sign-in page inside the signed-in `shell`, with its way to sign out, while the auth owner still reports the old session. In the signed-in tree, a route that declares `staticData: { signedOut: true }` renders without `shell`; a signed-out visitor still sees it inside `shell`.

### Breaking

- `useDeployUpdate` and `useUpdateBlocker` from `@shivaedev/react/client/adapters/useDeployUpdate.ts` are removed. Read `useAtomValue(update.state)` for `available` and `version`, and call `update.reload` from the reload control.
- `deployUpdate` from `@shivaedev/react/client/deployUpdate.ts` no longer takes `activate`, and returns only `{ state, reload }`: `activation`, `controller`, `block` and `state.blocked` are gone, and it has no type parameter. Delete `activate`, write `ReturnType<typeof deployUpdate>` without one, and reload from the application's own control when `available` turns `true`.
- `useUndoableChange` from `@shivaedev/react/client/useUndoableChange.ts` is removed. Dispatch the command with `useAction` and publish the Undo from its `notices.onSuccess` descriptor, whose `action.run` sends the inverse payload with the returned `version` as `expectedVersion`.
- `useNewId` from `@shivaedev/react/client/adapters/useNewId.ts` is removed. Generate the id inside the Effect that needs it with `SecureRandom.uuidV4()` from `effect/crypto`.
- `usePromiseAction` from `@shivaedev/react/client/adapters/usePromiseAction.ts` is removed. Wrap the call in `Effect.tryPromise` inside an `Atom.fn` atom created once in the application's own `adapters/` module, and pass that atom to `useAction`.
- `authQuery` from `@shivaedev/react/client/authQuery.ts` is removed. Build the same atom family directly: `Atom.family((input) => Atom.make(read(input)))` from `effect/reactivity/Atom`, where `read` is identity's `authQuery` reader, and render it with `useQuery`.
- `QueryViewDefaults`, `QueryViewRenderers` and `defaultQueryViewRenderers` from `@shivaedev/react/client/QueryView.ts` are removed. Pass `loading` and `failure` to each `QueryView` that needs its own layout; without them it shows the package's default.
- `useQuery` no longer takes `notice`, and `QueryOptions` from `@shivaedev/react/client/resultState.ts` has no type parameter. Delete the option: a plain query's failure shows in its `QueryView`, and a route's loaded query, `useLoaderQuery` or an editor publishes its failed refreshes through `failures` or `queryFailures`.
- `SessionBoundary` no longer takes `queryRetention`. Delete the prop; query retention keeps its fixed policy of five minutes, 100 idle results and about 5 MB stored.
- `SessionApp`, `sessionRouter` and the `SessionRouting` type no longer take `onCatch`, because the session router now reports each error a route's error boundary catches to `appHost`'s `POST /_platform/errors` route itself, as `useBrowserErrors` reports uncaught ones. Delete `onCatch` and your re-dispatch helper.
- `permissionGuard` from `@shivaedev/react/adapters/permissionGuard.ts` no longer takes `origin`. Delete the option: a guest page's `returnTo` is followed only when it is a path on the app, and any absolute URL, the app's own origin included, lands on `/`, as it already did for a guard built without `origin`. Under `SessionApp` this now holds too.
- `browserTracing` from `@shivaedev/react/client/adapters/browserTracing.ts` no longer takes `serviceVersion`. Delete the option; browser spans name only their `serviceName`.
- `browserTracing` no longer takes `exportInterval`. Delete the option; browser spans export on Effect's default interval and whenever the page hides.

## 0.67.0 - 2026-12-08

### Added

- `ConnectionProvider` from `@shivaedev/react/client/useConnectionStatus.ts` supplies the connection to an application that does not render `SessionApp`.

### Breaking

- `useConnectionStatus` takes no client and reads the connection of the screen it renders in: under `SessionApp`, the session's connection, so a client module's route components and the application's `shell` can show Reconnecting; elsewhere, the client of the nearest `ConnectionProvider`. A call outside both throws while it renders. To migrate, render `<ConnectionProvider client={client}>` with the client returned by `makeClient` where the application provided its own client context, and call `useConnectionStatus()` instead of passing a client. A surface that renders with no connection, such as a preview or a test, also renders inside a `ConnectionProvider`, for example with a fake idle `ActiveClient`.

## 0.66.0 - 2026-12-08

### Added

- `leaving(effect, { notice })` from `useLeaveSession()` shows a notice on the page a visitor lands on after their session ends, such as "Your account was deleted." The signed-out app's `NoticeHost` publishes it when it mounts; a failed `effect` drops it.

### Changed

- `useFailureWording` shows the `message` of a rejection the app declared, as it already did for a shared request rejection, so an app's failure renderer needs no wrapper of its own. A route's failure screen does the same for a declared rejection its handlers do not word, where it showed the failure host's `"unexpected"` words before. A rejection without a message still gets the failure host's wording.

### Fixed

- `sessionRouter` and `SessionApp` no longer stop the app with "Two routes serve …" when a module has a layout route with a path and an index child (`path: "/"`); TanStack serves the pair as one layout over one page, and a second route at the layout's path still stops the app.

## 0.65.0 - 2026-12-08

### Added

- a route whose first load fails with a rejection whose class is marked transient offers Retry and loads on its own once the query answers; a loaded query's refresh notice offers Retry for it, and a `QueryView`'s failure goes once the live query reads again.

### Fixed

- A visitor whose session ends while the app is open lands on sign-in once instead of looping. A read that answered `Unauthorized` sent them to sign-in, and the guest-only guard sent them straight back while the auth owner's session check was still in flight, until TanStack stopped with "Too many redirects". The sign-in page that redirect opens now keeps the visitor on that history entry, and every other page still follows the session the auth owner reports.

### Breaking

- `SessionApp` and `sessionRouter` no longer take `signIn`. Delete the `signIn` prop or option and serve the sign-in route at `/sign-in`, where the signed-out redirect sends visitors and where a new session continues to `returnTo`. `useSignOut` already takes no options: delete any `{ signIn }` argument still passed to it.
- `sessionRoot` from `@shivaedev/react/client/sessionRoot.ts` no longer takes `modules` and `signedIn`, so it no longer builds a root for a route tree assembled outside `sessionRouter`. `sessionRouter` builds the root route and hands it the signed-in shell's query. To migrate, drop the two options and add the app's routes through its client modules' `routes(root)`, so `sessionRouter` builds the tree.
- a `queryRoute` failure handler can no longer be `{ retry: true, show }`; mark the error class instead, and the route offers Retry for it.

## 0.64.0 - 2026-12-07

### Added

- A route that declares `staticData: { signedOut: true }` is only for signed-out visitors. A signed-in viewer who opens it, or signs in on it, goes on to its `returnTo` search value, or to `/` when there is none or it leaves the app's origin.
- A `clientModule` callback receives the module's connection as its second argument. The connection's `runtime` is the `AtomRuntime` the app's contract clients run on, so a screen that reads only time (through `useNow`) follows the app client's clock, a story's test clock included, without borrowing an unrelated operation's `.runtime`.
- `FailureLayout` carries the failure as `error`, so an application's `loadFailure` screen or `QueryViewDefaults` `failure` layout can tell one declared rejection from another, and a `heading` from the failed route's new `staticData.title`. The default failure screen shows that title as an `h1` above its message when the route declares one.
- a `queryRoute` failure handler may be `{ retry: true, show }`, so the route's failure screen offers Retry for a rejection the app declared when reading again can change the answer.
- one client module may declare `shell`, a `queryRoute` whose query the signed-in root route loads before any page renders. `useShellQuery()` from `@shivaedev/react/client/shellQuery.ts` returns its state, typed through the registered `SessionRouter`, and `undefined` for a signed-out visitor. When the shell's first load fails, the `loadFailure` screen shows without the shell, with Retry. Two modules that declare `shell` stop the app where it is built, with an error naming both.
- `sessionRoot` takes `modules` and `signedIn`, so a route tree built elsewhere gets the same root, the shell's loader included.
- a route whose first load fails with a rejection its query declared `transient` offers Retry and loads on its own once the query answers. A loaded query's refresh notice offers Retry for it, and a `QueryView`'s failure goes once the live query reads again.

### Fixed

- `browserTracing` stops exporting for the page after the host answers its first export with 404, logging one warning that the host serves no browser trace route and that `browserTraces` must be enabled on the host. Before, Effect's exporter retried every minute, sending a request and logging a warning each time. Any other refusal still leaves Effect's exporter to back off and try again.
- `useSignOut` runs its request through the same `leaving` wrapper in the auth owner's registry, so a sign-out that succeeds and unmounts the signed-in screens keeps its mark and a refused one clears it without a remount check.
- two module routes that serve the same path, one under a pathless layout or with another parameter name such as `/notes/$id` and `/notes/{$noteId}`, stop `sessionRouter` and `SessionApp` at construction with an error naming the path, instead of TanStack keeping one and never matching the other.
- `SessionBoundary` keeps the signed-in tree mounted while a sign-out request is pending, so the control that started it can show `useSignOut`'s `pending` as a busy state. A refused sign-out leaves the tree in place instead of remounting it and reloading its routes. The tree still unmounts once the request succeeds and stays held until the session clears.

### Breaking

- `useLeaveSession()` now returns `leaving(effect)`, which marks the history entry before `effect` runs and clears the mark if it fails, so a session check that finds the session ended before the request answers still lands on `/` (or on sign-in with nothing to return to when `/` needs a session) even though that ending interrupts the request and a refused request no longer leaves the mark behind. Wrap the request that ends the session instead of calling `leave()` after it answers: `leaving(account.delete.run(input))`.

## 0.63.0 - 2026-12-07

### Added

- `prerenderPages(modules, { ...routing, auth })` from `@shivaedev/react/client/prerender.ts` renders every marketing page to static HTML at build time, using the same function that builds `SessionApp`'s signed-out router, and returns each page's `path`, `head` and `body`. It refuses a marketing page and names the route when the page has a path parameter, a loader, a `beforeLoad`, a parent that requires a signed-in viewer or a permission, a request to the server, or a render that throws.
- `SessionApp` takes `checking`, the screen it shows while the auth owner's first session check has not answered. A marketing location renders its page at once instead, loading its routes before it renders so the browser hydrates the prerendered markup without a mismatch and keeps it once the check answers signed out.
- `SessionBoundary` takes `pending`: while it is true the boundary renders `signedOut` and wipes no stored results.
- `react-dom` is an optional peer, needed only by `prerenderPages`.

### Fixed

- An app with a marketing route at `/` and a top-level module route at `/` no longer stops with TanStack's `Duplicate routes found with id: /` when a signed-out visitor opens it. The signed-out tree now leaves out the module's `/` route, so the visitor gets the marketing home and a signed-in viewer still gets the module's route.

### Breaking

- `SessionApp`'s `session` no longer treats `undefined` as signed out: `undefined` now means the auth owner has not answered yet, and only `null` means signed out. An app that gated `SessionApp` behind its own "checking your session" screen passes the session through instead and moves the screen into `checking`:

  ```tsx
  const session = useQuery(auth.session.atom);
  <SessionApp {...routing} checking={<p role="status">Checking your session…</p>} session={Option.getOrUndefined(session.data)} />;
  ```

  `session.data` is empty until the first check answers and holds `null` once it answers signed out. An app that passed `undefined` for a signed-out visitor passes `null`.

## 0.62.0 - 2026-12-07

### Added

- a client module route that declares `staticData: { marketing: true }` is a marketing page: public whether or not a session exists, rendered without `SessionApp`'s `shell`. A marketing route at `/` is the signed-out home; a signed-in viewer at `/` gets the app's own home, `home` or a module route at `/`, and the marketing home when the app has neither. A marketing route that also declares `signedIn` or `permission` stops the router at construction with an error naming its path.
- `useLeaveSession()` from `@shivaedev/react/client/adapters/useSignOut.ts` marks a session that ends another way, such as an account deletion, so the signed-out app lands it on `/` as a sign-out, with nothing to return to.

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

### Breaking

- `@shivaedev/react/adapters/sessionRecheck.ts` moved to `@shivaedev/react/sessionRecheck.ts`, and its `recheckUnauthorized` returns `void` instead of a `Promise<void>`, because the session recheck it starts is synchronous. Update the import path and drop any `await` on the call.
- `useSignOut(action)` takes no options, and a sign-out under `SessionApp` lands on `/` instead of the `signIn` path. Remove the `{ signIn }` argument at each call. Declare a marketing route at `/` for a public page to land on; an app whose `/` needs a session still sends the visitor on to its `signIn` path, with nothing to return to. Outside `SessionApp`, the hook navigates to `/` after a successful sign-out. `SessionApp`'s `signIn` and the router's `redirects.signedOut` keep sending signed-out visitors of signed-in routes to sign-in with `returnTo`, unchanged. An account deletion that navigated to sign-in itself calls `useLeaveSession()` and then its session check instead.

## 0.61.2 - 2026-12-07

### Changed

- a route that spreads a `queryRoute` and whose query fails with a transient failure (`ServiceUnavailable`, `AuthUnavailable` or `TooManyRequests`, as `isTransientFailure` decides) now recovers on its own instead of waiting for Retry. Its failure screen holds the route's query, so the query's live retry reads again on its capped backoff and at once when the browser comes back online or the page becomes visible, and the loader runs again once the query answers. Other route failures keep their failure screen until Retry.

## 0.61.1 - 2026-12-07

### Changed

- Update `@shivaedev/identity` from 0.45.2 to 0.45.3.

## 0.61.0 - 2026-12-07

### Added

- `browserTracing(options?)` from `@shivaedev/react/client/adapters/browserTracing.ts` is the client half of `appHost`'s `browserTraces`. It provides Effect's OTLP tracer, which exports JSON to the host's browser trace route. It flushes buffered spans with `keepalive` when the page fires `pagehide` or becomes hidden, and takes an optional `fetch` for DOM stories. Add it with `Atom.runtime.addGlobalLayer(browserTracing())`, and remove a hand-written `OtlpTracer.layer`, `OtlpSerialization.layerJson` and `FetchHttpClient` stack.
- `SessionApp` and `sessionRouter` take a `signIn` option that names the app's sign-in path, `/sign-in` by default. The signed-out redirect, the return after sign-in and the landing after sign-out all use it. An app that serves sign-in elsewhere passes `signIn="/login"` to `SessionApp` and the same path to `useSignOut`.

### Fixed

- Under `SessionApp`, signing out with `useSignOut` lands on the sign-in path once even when the component that dispatched it has unmounted, which it always has, and on routes open to signed-out visitors as well as guarded ones. Before, the visitor stayed on a public route such as `/` after the session ended. Apps need no change.

## 0.60.5 - 2026-12-07

### Changed

- Update `@shivaedev/access` from 0.7.2 to 0.7.3.
- Update `@shivaedev/contract` from 0.59.3 to 0.59.4.
- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.
- Update `@shivaedev/form` from 0.21.3 to 0.21.4.
- Update `@shivaedev/identity` from 0.45.0 to 0.45.1.

## 0.60.4 - 2026-12-07

### Changed

- Update `@shivaedev/identity` from 0.44.5 to 0.45.0.

## 0.60.3 - 2026-12-06

### Changed

- Update `@shivaedev/access` from 0.7.1 to 0.7.2.
- Update `@shivaedev/contract` from 0.59.2 to 0.59.3.
- Update `@shivaedev/errors` from 0.15.0 to 0.15.1.
- Update `@shivaedev/form` from 0.21.2 to 0.21.3.
- Update `@shivaedev/identity` from 0.44.4 to 0.44.5.

## 0.60.2 - 2026-11-22

### Changed

- Update `@shivaedev/contract` from 0.59.1 to 0.59.2.
- Update `@shivaedev/identity` from 0.44.3 to 0.44.4.

## 0.60.1 - 2026-11-22

### Changed

- Update `@shivaedev/form` from 0.21.1 to 0.21.2.

## 0.60.0 - 2026-11-22

### Added

- A route's `useLoaded()` returns the handlers its `queryRoute(buildQuery, { failures })` declares as `queryFailures`, beside `loaded` and `query`; `LoadedRow<TQuery>` from `@shivaedev/react/client/adapters/queryRoute.ts` types that row for a component that takes it as a prop, keyed on the query the route reads, such as `LoadedRow<ReturnType<ContractClient<typeof Notes>["get"]["query"]>>`, and requires a handler for each rejection the app declared for that query. An editor that spreads it words its failed refreshes with the route's handlers, so an editor that passed no `queryFailures` now also uses the optional handlers the route declares, such as one for a shared rejection. A screen can delete an editor's `queryFailures` that repeats the route's `failures`; one given after the spread still wins.

## 0.59.6 - 2026-11-22

### Changed

- Update `@shivaedev/identity` from 0.44.2 to 0.44.3.

## 0.59.5 - 2026-11-22

### Changed

- A route's loaded query that fails to refresh with a rejection the app declared shows its handler's notice without the default Retry, as the route's failure screen does when the first load fails with it, since reading again brings the same answer. A handler that returns its own `action` keeps it on the notice, and every other failure keeps its Retry.

## 0.59.4 - 2026-11-21

### Changed

- Update `@shivaedev/access` from 0.7.0 to 0.7.1.
- Update `@shivaedev/contract` from 0.59.0 to 0.59.1.
- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.
- Update `@shivaedev/form` from 0.21.0 to 0.21.1.
- Update `@shivaedev/identity` from 0.44.1 to 0.44.2.

## 0.59.3 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.58.0 to 0.59.0.
- Update `@shivaedev/identity` from 0.44.0 to 0.44.1.

## 0.59.2 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.43.0 to 0.44.0.

## 0.59.1 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.42.0 to 0.43.0.

## 0.59.0 - 2026-11-21

### Fixed

- A route whose first load fails with a rejection the app declared shows what the route's own `failures` handlers return for its refresh notice, the server's message for `"message"`, instead of the notice host's unexpected-failure wording. The failure screen offers no Retry for such a rejection, since reading again brings the same answer; every other failure keeps its wording and its Retry.

### Breaking

- `queryRoute(buildQuery, { failures })` now takes the handlers for the rejections the app declared, and the declaration does not compile without them; a route's `useQuery()` takes only `keepPreviousData`. Move the `failures` passed to the route's `useQuery({ failures })` into the route's `queryRoute(...)` options, beside `redirects`. A route whose query can fail with a declared rejection now needs them even when its screen only calls `useLoaded()`.
- `FailureLayout`'s `retry` is optional: the router's failure screen leaves it out where reading again cannot help. An application's `loadFailure` screen or `QueryViewDefaults` failure renderer renders its Retry button only when `retry` is given.

## 0.58.1 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.41.0 to 0.42.0.

## 0.58.0 - 2026-11-21

### Added

- a route's loaded query (`queryRoute(...).useQuery()`, `useLoaderQuery`) and an editor given the route's loaded row publish a failed refresh to the mounted `NoticeHost` without screen code. The last data and the draft stay; a shared request rejection shows the server's `message`, and a server outage, an `InternalServerError`, a defect or an untagged failure shows the host's `failure` wording. The notice carries a Retry action that refreshes the query, a query shows one such notice at a time, and the notice goes when the query next succeeds. A lost connection and a refused read publish nothing.
- a route under `SessionApp` or `sessionRouter` whose loader fails shows a default failure screen without declaring `errorComponent`, worded as a notice would be, with a Retry that reruns the route's own query. Pass `loadFailure` in the routing options to replace that screen once for every route; it receives `FailureLayout` (`{ message, retry, retrying }`) from `client/QueryView.ts`. A refusal still shows `forbidden`, `NotFound` still shows the not-found screen, and an error thrown while a route renders still reaches the application.
- `QueryView`'s default failure words a server failure with the mounted `NoticeHost`'s `failure` wording, so an application states that wording once.
- an `authSession` retries its own failed checks, whether or not a `SessionBoundary` or `SessionApp` is mounted, so an app that cannot reach its host at launch reaches the signed-in screen once the host answers. The next check goes out 1 second after a failure, doubling up to every 30 seconds, and at once on a visible `online` or `visibilitychange` event. While it waits, the atom reports the failure as `waiting`. `refresh` still settles with one check's outcome. `authSession(read, { runtime })` runs the retries on another atom runtime, such as one carrying a story's controlled Clock; `SessionRuntime` names the runtime it takes.

### Breaking

- a route's `useQuery()` and `useLoaderQuery` take `{ keepPreviousData, failures }` in place of `useQuery`'s options. Remove a `notice` callback that worded shared rejections or outages, since the default now shows them; move the wording of a rejection the app declared into `failures: { Tag: handler }`, where a handler receives the error and returns a notice descriptor or `"silent"`, or use `"message"`. Such a rejection now needs a handler: the call does not compile without one.
- `useEditor` drops `queryNotice`. An editor given `loaded` publishes its query's failed refreshes by default and takes `queryFailures` for a rejection the app declared, which it requires; an editor without `loaded` shows its query's failures through `QueryView`.
- `QueryViewDefaults`' and `QueryViewRenderers`' `failure` receives `{ message, retry, retrying }` in place of `(error, query)`, so it lays out words the server or the notice host already chose. Move framework-failure wording into `NoticeHost`'s `failure` and keep only the layout. `queryFailureMessage` is removed; the default failure reads the host's wording instead. A view's own `failure(error, query)` is unchanged.
- `FailureHostContext` holds `{ report, word }` in place of the report function.
- `sessionRouter`'s `defaultErrorComponent` is the route failure screen in place of `PermissionBoundaryError`.
- `SessionBoundary` and `SessionApp` no longer retry a failed `recheck`; they share an in-flight check and leave retrying to the session atom. Delete the `runtime` prop from `SessionBoundary` and pass that runtime to `authSession(read, { runtime })` instead. A void `recheck` callback keeps its own retry policy.
- `@shivaedev/react/client/useSessionRetry.ts` is deleted, because the session atom now retries a failed check by itself. Delete the import, the `useSessionRetry(...)` call and any retry code of the application's own built around it.
- `AuthSessionOptions` from `@shivaedev/react/client/authSession.ts` now holds only `runtime`. The `{ remember }` options moved to the new `RememberedSessionOptions`, which also takes `runtime`; an application that names `AuthSessionOptions` for `{ remember }` names `RememberedSessionOptions` instead. Calls such as `authSession(read, { remember })` are unchanged.
- a failed session check reads as `waiting` while it retries, so `useQuery(session.atom).pending` stays true after a failure. A screen that showed "checking" while `pending` and a failure only afterwards checks for the failure first.

## 0.57.1 - 2026-11-21

### Changed

- Update `@shivaedev/identity` from 0.39.0 to 0.40.0.

## 0.57.0 - 2026-11-21

### Added

- `SessionApp` from `@shivaedev/react/client/SessionApp.ts` mounts an application's session and routes in one element. It takes the `clientApp` value, the auth actions, the current session, `recheck`, `persist`, an optional `history`, and the app's own `home`, `shell`, `forbidden` screen, `notFound` page, `parseSearch` and `stringifySearch`, plus `onCatch`, the router's `defaultOnCatch`, and `hidden`, which shows a refused route as not found instead of `forbidden`. It renders `SessionBoundary` with the app's `connect` and `warm`, identifies a generation by `session.user.id`, signs out through `auth.signOut`, builds one router per session generation with the current session readable as `session()` in route context, routes a signed-out visitor through the app connected with no session, and continues a fresh sign-in at `/sign-in` to its `returnTo`. Every route comes from the client modules; `home` renders at `/` while no module route claims it.
- `sessionRouter(options)` from `@shivaedev/react/client/sessionRouter.ts` builds that router for one connection, for kits and hosts without a session boundary, and `SessionRouter<typeof app>` types it for TanStack's `Register`. Its root route, `sessionRoot()` from `@shivaedev/react/client/sessionRoot.ts`, checks every matched route with `permissionGuard`, adds the permission of the module admin page whose path or detail path matches the location segment by segment (a `$id`, `{$id}` or `{-$id}` segment matches any one segment, so a literal route such as `/admin/reports/new` under a detail path is guarded too, and the bare `/admin` needs the first page's permission), takes the app's `notFound` as its `notFoundComponent`, and sends signed-out visitors to `/sign-in` with the requested location in `returnTo`. The router sets `defaultPendingMs: Infinity`, `disableGlobalCatchBoundary` and `defaultErrorComponent: PermissionBoundaryError`, wraps the app's shell in `PermissionBoundary` with the `forbidden` screen, and renders through react's `RouterProvider`.
- `SessionBoundary` gives its signed-out tree its `recheck` and retry policy. `useSessionRecheck()` works there, so a sign-in screen asks for the session it created.

### Changed

- a `useQuery` or `useAction` result that fails with `Unauthorized` in `SessionBoundary`'s signed-out tree now asks for one session check, as it does signed in; a check that answers signed out asks no second time.

### Breaking

- the `Register` interface of `@shivaedev/react/client/module.ts` takes the app's `auth` and `session` types in place of `root`, and `RootRoute` is the root route `SessionApp` builds. Replace `interface Register { readonly root: ReturnType<typeof rootRoute> }` with `interface Register { readonly auth: AuthActions; readonly session: AppSession }`, delete the app's own root route, and read `adminPages`, `auth`, `modules`, `navigate`, `redirects`, `registry` and `session()` from the root route's context as before.

## 0.56.0 - 2026-11-21

### Added

- `clientModule(contracts, (clients) => parts)` from `@shivaedev/react/client/module.ts` names the contracts a module's screens call, once, under the module's own names, and hands the callback a typed bound client for each; its parts are `routes: (root) => [...]`, `warm`, `admin`, `menu`, `overlays` and `footer`. Module routes get a typed root through the `Register` interface, which the application augments once with `{ readonly root: ReturnType<typeof rootRoute> }`. `AdminNavigation` describes an admin page for navigation by its shape.
- `clientApp(modules, options?)` from `@shivaedev/react/client/app.ts` makes one client over every module's contracts with `makeClient`, binding a contract that two modules name once, and returns `connect` and `warm` that spread into `SessionBoundary`. The connection carries `routes(root)`, `adminPages`, `modules` and the client's activity, `runtime` and `sync`; `options` takes `url`, `protocol`, `headers` and the other client options for story kits and native shells.

## 0.55.1 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.55.0 to 0.56.0.
- Update `@shivaedev/identity` from 0.38.1 to 0.38.2.

## 0.55.0 - 2026-11-21

### Added

- `NoticeHost`'s default wording for a command whose socket the host closed with code 1009, because the message was over its body limit, is `What you sent is too large for the server. Try again with something smaller.` instead of the lost-connection message.

### Breaking

- `usePendingCommand` no longer takes `queries`. Delete the option: the hold already lasts until the command is reflected, which every query the command changed now shows.
- `UnexpectedFailure["kind"]` has the new member `"tooLarge"` for that failure, so an application's own `failure` wording can tell it apart from `"connection"`. To migrate, add a `"tooLarge"` case to a `switch` over `kind` that lists every kind, or let its default branch show `failure.message`.

## 0.54.1 - 2026-11-21

### Fixed

- a live query's `Unauthorized` failure asks the session's auth owner to recheck once. It reached the screen through the query's result and through the live status, and a recheck that returned at once ran twice.

## 0.54.0 - 2026-11-21

### Added

- `RouterProvider` from `@shivaedev/react/RouterProvider.ts` takes TanStack's `RouterProvider` props and renders it, and holds `useFirstSettled` until the first route has rendered, so the hook reveals a routed first screen in one step wherever it is called. Swap the import of TanStack's `RouterProvider` for this one; nothing else changes.

### Changed

- `useFirstSettled(client)` turns `true` once the screen that calls it has rendered and nothing on the client is waiting, so a first screen that reads no query, such as a blank form or a welcome page, is revealed instead of waiting forever. A screen that reads queries is still revealed in one step after they answer, and a query that shows a stored or retained result does not hold the reveal back while it revalidates.

### Breaking

- import from `@shivaedev/react/Forbidden.ts` instead of `@shivaedev/react/adapters/Forbidden.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/PermissionContext.ts` instead of `@shivaedev/react/adapters/PermissionContext.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/queryRouteFailure.ts` instead of `@shivaedev/react/adapters/queryRouteFailure.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/screenPending.ts` instead of `@shivaedev/react/adapters/screenPending.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/signInRedirect.ts` instead of `@shivaedev/react/adapters/signInRedirect.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/useLatestCallback.ts` instead of `@shivaedev/react/adapters/useLatestCallback.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/SessionSignOut.ts` instead of `@shivaedev/react/client/adapters/SessionSignOut.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/crypto.ts` instead of `@shivaedev/react/client/adapters/crypto.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/handlerRuntime.ts` instead of `@shivaedev/react/client/adapters/handlerRuntime.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/useActionResult.ts` instead of `@shivaedev/react/client/adapters/useActionResult.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/useConnectionStatus.ts` instead of `@shivaedev/react/client/adapters/useConnectionStatus.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/useFeedback.ts` instead of `@shivaedev/react/client/adapters/useFeedback.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/useQueryNotice.ts` instead of `@shivaedev/react/client/adapters/useQueryNotice.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/useSessionRetry.ts` instead of `@shivaedev/react/client/adapters/useSessionRetry.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/useSubmissionCallbacks.ts` instead of `@shivaedev/react/client/adapters/useSubmissionCallbacks.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/useUndoableChange.ts` instead of `@shivaedev/react/client/adapters/useUndoableChange.ts`, which moved out of `adapters/`.
- import from `@shivaedev/react/client/useWarmQueries.ts` instead of `@shivaedev/react/client/adapters/useWarmQueries.ts`, which moved out of `adapters/`.
- a `useFirstSettled` above TanStack's own `RouterProvider` now turns `true` at the first render, before the first route exists. Import `RouterProvider` from `@shivaedev/react/RouterProvider.ts` in place of TanStack's, with the same props, and the hook waits for the first route again.

## 0.53.0 - 2026-11-20

### Added

- `SessionBoundary` takes `persist`, a storage Layer such as `browserQueryStorage`. Every result retention keeps is written to the device for the user `identify` names, within a second of settling and at once when the page hides, bounded by `queryRetention.capacity` and `queryRetention.storedBytes` (about 5 MB by default). The next generation for that user reads them before its first screen, so a reload shows the last results at once, marked `stale` and `refreshing` like retained ones, and a route loader commits without waiting. The boundary wipes stored results when the session ends or comes back signed out, and the previous user's when another user signs in. The person's data then rests on the device, readable by anyone using that browser profile.
- a sign-out through `SessionBoundary`'s `signOut` action wipes the stored results as soon as the request succeeds, and the remembered session too when `persist` also supplies the session memory, such as `Layer.merge(browserSessionMemory, browserQueryStorage)`.

### Changed

- when a command or form save succeeds, the failure notices that same hook published earlier go without Dismiss. A notice nobody resolves still stays until dismissed or expired.

### Breaking

- a function provided to `FailureHostContext` returns the published notice's dismiss function, or `undefined` when it published nothing.

## 0.52.0 - 2026-11-20

### Added

- `authSession(read, { remember: browserSessionMemory })` answers at once with the remembered session, marked as refreshing, and checks the session in the background, so `SessionBoundary` renders and the live socket opens while the check is on the wire. The same user keeps the generation with refreshed permissions, another user starts a new one, a signed-out answer wipes the memory before the signed-out screen renders, a failed check keeps the remembered session rendering, and past the remembered expiry the launch waits for the check. With `remember`, the session's value is `RememberedSession | null`.
- with `remember`, the session has `signOut(request)`, which wipes the memory as soon as the sign-out request succeeds, so a relaunch starts without a remembered session even when the session check after the sign-out never answers.
- `SessionBoundary` takes `warm`, a function of the session's client that returns bound query atoms, such as `warm={(client) => [client.water.day.query({ date }), client.notes.list.query()]}`. Each listed query is mounted in the session's registry when the generation commits and stays subscribed until sign-out, another user or unmount, so a screen that reads it later renders its current value in its first render, also after a long idle stretch. The list is read again on every render and compared by atom identity: a changed payload opens the new query and hands the old one to retention. A warm query that no screen reads does not hold back `useFirstSettled`. Each listed query holds one subscription on the host for the whole session. Delete components that only mounted queries to keep them warm and list those queries instead.

### Changed

- `PermissionBoundary` runs the router's guards again when the grants of its session change without a navigation, so a screen that needs a removed grant is replaced by the refusal.

## 0.51.0 - 2026-11-20

### Added

- the result of `queryRoute(buildQuery)` has `useQuery(options?)`, which reads the route's query with the current match's params, decoded search, context and loader value, so a route's component no longer names the operation and its arguments again. `useLoaded()` returns the same atom as `query` and the loader value as `loaded`, to spread into a loader-backed `useEditor`. Replace `useLoaderQuery(api.get.query({ id }), route.useLoaderData())` in a route's component with `noteQuery.useQuery()`, keeping the `queryRoute` result as `noteQuery`; `useLoaderQuery` stays for loaders written with `loadQuery`.
- a query route reads `redirects` from the router context, so `redirects.signedOut` and `redirects.refused` are stated once for every query route. A route's own `queryRoute(buildQuery, { redirects })` still overrides them for its query.
- `signInRedirect(path)` in `adapters/signInRedirect.ts` builds a signed-out redirect to `path` that carries the requested location in `returnTo`.

### Changed

- from this version, with the `@shivaedev/quality` release of this change, write a `failures` handler inline in the component: `useEditor(api.retitle, { query, fixed: { id }, failures: { SubtitleRejected: (error) => ({ field: "title", message: error.message }) } })`. The 0.50.0 note said to declare a handler such as `onTitle` or `couldNotRemove` outside the component because Biome's `noNestedComponentDefinitions` read it as a component; that is no longer needed, and the README now shows the inline form.

### Breaking

- `queryRoute` moves to `client/adapters/queryRoute.ts`, beside the client hooks its `useQuery()` uses. Change `@shivaedev/react/adapters/queryRoute.ts` imports to `@shivaedev/react/client/adapters/queryRoute.ts`.
- `permissionGuard` takes `signedOut`, the redirect callback, in place of the `signIn` path. Before: `permissionGuard({ session, signIn: "/sign-in" })`. After: put `redirects: { signedOut: signInRedirect("/sign-in") }` in the router context and pass it to the guard: `beforeLoad: ({ context, ...route }) => permissionGuard({ session, signedOut: context.redirects.signedOut })(route)`.

## 0.50.0 - 2026-11-20

### Added

- `NoticeHost` takes `failure(unexpected)`, the application's one wording for a lost connection, a server outage, an `InternalServerError`, a defect or an untagged failure, called once per failed invocation. Without it the host shows `Could not reach the server. Check your connection and try again.`, the server's redacted message, or `Something went wrong. Try again.`, never a cause. Without `render`, notices render with `role="alert"` or `role="status"` and a Dismiss button. A `Notice` carries `kind`: `"success"`, `"rejection"` or `"failure"`.
- `QueryViewDefaults` in `client/QueryView.ts` sets the application's default `failure` and `loading` rendering for every `QueryView` below it.
- `useCreate` and `useEditor` take their form fields from the command's payload schema when `fields` is omitted, and `useEditor` fills its inputs by encoding each row with those fields when `values` is omitted. `fixed` supplies the payload fields the form does not edit, and every save sends `{ ...fixed, ...values }`. `fixed` and the form's fields must cover the payload exactly: a missing key, a key outside the payload or a value of the wrong type does not compile, and the error names the key. Passing a bound query where a command belongs reports `a bound query only reads: read it with useQuery, and pass a command here`.

### Breaking

- a bound command given to `useAction`, `usePendingCommand` or `useUndoableChange`, and the save of `useCreate` or `useEditor`, now show their failures without screen code. A shared rejection from `@shivaedev/errors/taxonomy.ts` publishes its server message through the mounted `NoticeHost`; a rejection whose `field` names a form field still lands on that field; `Unauthorized` still rechecks the session and now also shows its message; interrupted work publishes nothing. Delete screen-local alerts that only repeated the message, such as `{Option.isSome(editor.failure) && <p role="alert">{editor.failure.value.message}</p>}`.
- `notices.onFailure` and `rejectField` are removed in favour of one per-tag `failures` option. Before: `useAction(api.remove, { notices: { onFailure: () => ({ message: "Could not remove" }) } })`. After: `useAction(api.remove, { failures: { Conflict: couldNotRemove } })` with `function couldNotRemove() { return { message: "Could not remove" }; }` declared outside the component, or leave it out to show the server's message. Before: `useEditor(api.retitle, { query, fixed: { id }, rejectField: (error) => ({ field: "title", message: error.message }) })`. After: `useEditor(api.retitle, { query, fixed: { id }, failures: { SubtitleRejected: onTitle } })` with `function onTitle(error: SubtitleRejected) { return { field: "title" as const, message: error.message }; }` declared outside the component, because Biome's `noNestedComponentDefinitions` reads a one-parameter function under a PascalCase key inside a component as a component. A handler receives the error and the invocation's input and returns a notice descriptor, a field rejection (form hooks only) or `"silent"`; `"message"` shows the error's own message and `"silent"` shows nothing for that tag. `silent: true` shows nothing for any failure of the call.
- a command or save that can fail with a rejection the application declared for itself does not compile until `failures` names it; the error names the tag, for example `Property '"failures.SubtitleRejected"' is missing`. Add `failures: { SubtitleRejected: "message" }`, or a handler, to each such call.
- `QueryView`'s `loading` and `failure` are optional. Without them the view renders the application's `QueryViewDefaults`, or a `Loading…` status and the failure's message with a Retry button that calls `refresh`. A query that can fail with an application-declared rejection still requires `failure`. Remove `loading` and `failure` renderers that repeated the default.
- `useAction` takes the bound command instead of a runtime and its `run`. The plain action atom form `useAction(atom)` is unchanged. Before: `useAction(NotesClient.runtime, api.remove.run, { onSuccess })`. After: `useAction(api.remove, { onSuccess })`. For an Effect that is not a single bound command, pass `{ run, runtime }`: `useAction({ run: save, runtime: NotesClient.runtime })`.
- `useCreate` takes the operation first and its options second; the `create` and `runtime` options are gone, and `fields` is optional. Before: `useCreate({ fields: NoteFields, initialValues: { title: "" }, create: api.create.run, runtime: NotesClient.runtime })`. After: `useCreate(api.create, { initialValues: { title: "" } })`. Keep `fields` when an input holds another encoding than the payload, such as `Schema.NumberFromString` for a number typed as text.
- `useEditor` takes the operation first and its options second; the `save` and `runtime` options are gone, and `fields` and `values` are optional. Before: `useEditor({ query: api.get.query({ id }), fields: NoteFields, values: (note) => ({ title: note.title }), save: (values) => api.update.run({ id, ...values }), runtime: NotesClient.runtime })`. After: `useEditor(api.update, { query: api.get.query({ id }), fixed: { id } })`. Pass `values(row)` when the row's shape differs from the fields; a payload field the row lacks, such as an expected version, goes in `fixed`. A save that composes several Effects passes `{ run, runtime }` as the operation: `useEditor({ run: (values) => save(id, values), runtime }, { fields, query, values })`.
- `useUndoableChange` and `usePendingCommand` take the bound command itself, and `useUndoableChange` takes `update` in its options. Before: `useUndoableChange({ ...api.change, runtime: NotesClient.runtime, update }, { describe })` and `usePendingCommand({ ...api.toggle, runtime: ItemsClient.runtime }, { value, wanted })`. After: `useUndoableChange(api.change, { describe, update })` and `usePendingCommand(api.toggle, { value, wanted })`. The `VersionedChangeCommand` and `PendingCommand` types are removed; both hooks accept any `{ run, runtime }`.
- the `CreateConfig` and `EditorConfig` types are now `CreateOptions` and `EditorOptions`, without the operation's members.

## 0.49.2 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.
- `useCreate` and `useEditor` accept a save failing with `Conflict` or `BadRequest` without `rejectField`. Drop `rejectField: fieldRejectionOf(Fields)` where it only repeated the default.

## 0.49.1 - 2026-11-19

### Changed

- Update `@shivaedev/access` from 0.6.3 to 0.6.4.
- Update `@shivaedev/contract` from 0.47.0 to 0.48.0.
- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.
- Update `@shivaedev/form` from 0.19.3 to 0.19.4.
- Update `@shivaedev/identity` from 0.32.3 to 0.33.0.

## 0.49.0 - 2026-11-18

### Breaking

- `usePendingCommand` holds the requested value until the command is reflected, when every live query open on the connection shows the server's state after it, in place of waiting for a watched query's next result. A command that changes nothing now frees its control. The hook takes the bound command and its client's runtime where it took an action atom: change `usePendingCommand(toggle(row.id), { queries: [list], value, wanted })`, with `toggle` an `Atom.family` of `ItemsClient.runtime.fn(...)`, to `usePendingCommand({ ...api.toggle, runtime: ItemsClient.runtime }, { value, wanted })`, pass the row's id in the dispatched input and delete the family. `queries` is optional: keep it, as an array with a stable identity, only for queries the client reloads itself, such as those of a `live: false` client. `result`, `data` and `cause` now settle when the command is reflected.

## 0.48.1 - 2026-11-18

### Changed

- Update `@shivaedev/contract` from 0.45.0 to 0.46.0.
- Update `@shivaedev/identity` from 0.32.1 to 0.32.2.

## 0.48.0 - 2026-11-18

### Added

- `useFirstSettled(client)` from `@shivaedev/react/client/adapters/useFirstSettled.ts` tells an application when a session's first screen is ready. It returns `false` until a query mounted on the client has delivered its first success or failure and no mounted query awaits a first result and no command is in flight, then stays `true` for that client through later commands and newly mounted queries. A new session generation whose `connect` makes a new client starts at `false` again, and a client that mounts no query stays at `false`.

### Changed

- `useAction(runtime, run)` with a `run` function written inline in the component fails its next render with an error that names `useAction`, says `run` is the action's identity and gives the fix: pass a bound command such as `api.rename.run`, or wrap the function in `useCallback` or `useMemo`. Such a component used to fail with React's `Too many re-renders`. Replacing a mounted control's command with another stable function works as before.

## 0.47.3 - 2026-11-11

### Changed

- Update `@shivaedev/identity` from 0.31.2 to 0.32.0.

## 0.47.2 - 2026-11-11

### Fixed

- A route whose component mounts after its loader read a query now continues the loader's subscription and first result, so the query handler runs once per page view, for live and `live: false` queries alike. `loadQuery` keeps a successful query mounted for a five-second hand-over window on the query runtime's `Clock`; a route that is left or never mounts releases it when the window passes.
- `screenPending()` settles while a live query is mounted. A live query still keeps the screen pending until its first answer arrives; its open subscription no longer keeps it pending forever.

## 0.47.1 - 2026-11-10

### Changed

- Update `@shivaedev/contract` from 0.43.4 to 0.43.5.
- Update `@shivaedev/identity` from 0.31.0 to 0.31.1.

## 0.47.0 - 2026-11-08

### Added

- Add shared notice descriptor types at `@shivaedev/react/noticeTypes.ts`.

### Breaking

- Move `@shivaedev/react/NoticeContext.ts` to `@shivaedev/react/client/NoticeContext.ts`, `@shivaedev/react/PermissionContext.ts` to `@shivaedev/react/adapters/PermissionContext.ts`, `@shivaedev/react/RecheckContext.ts` to `@shivaedev/react/client/RecheckContext.ts`, `@shivaedev/react/SignOutRegistryContext.ts` to `@shivaedev/react/client/SignOutRegistryContext.ts`, `@shivaedev/react/notices.ts` to `@shivaedev/react/client/notices.ts`, and `@shivaedev/react/sessionRecheck.ts` to `@shivaedev/react/adapters/sessionRecheck.ts`; update imports to the new paths.
- Move `@shivaedev/react/adapters/useNoticePublisher.ts` to `@shivaedev/react/client/adapters/useNoticePublisher.ts`, `@shivaedev/react/adapters/usePermissionFailure.ts` to `@shivaedev/react/client/adapters/usePermissionFailure.ts`, `@shivaedev/react/adapters/useQueryNotice.ts` to `@shivaedev/react/client/adapters/useQueryNotice.ts`, and `@shivaedev/react/adapters/useSubmissionCallbacks.ts` to `@shivaedev/react/client/adapters/useSubmissionCallbacks.ts`.
- `useLoaderHandoff` in `@shivaedev/react/adapters/useLoaderHandoff.ts` now reads the registry from React context. Change `useLoaderHandoff(registry, atom)` to `useLoaderHandoff(atom)`.

## 0.46.7 - 2026-11-08

### Changed

- Update `@shivaedev/contract` from 0.43.3 to 0.43.4.
- Update `@shivaedev/identity` from 0.30.5 to 0.30.6.

## 0.46.6 - 2026-11-08

### Fixed

- `usePendingCommand` keeps the requested value after a successful command until a watched query delivers its next settled Result, so a switch backed by a live query no longer flips back to the old value before the server's push arrives.

## 0.46.5 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.2 to 0.43.3.
- Update `@shivaedev/identity` from 0.30.4 to 0.30.5.

## 0.46.4 - 2026-11-07

### Changed

- Update `@shivaedev/identity` from 0.30.3 to 0.30.4.

## 0.46.3 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.1 to 0.43.2.
- Update `@shivaedev/identity` from 0.30.2 to 0.30.3.

## 0.46.2 - 2026-11-07

### Changed

- Update `@shivaedev/access` from 0.6.0 to 0.6.1.
- Update `@shivaedev/contract` from 0.43.0 to 0.43.1.
- Update `@shivaedev/errors` from 0.10.0 to 0.10.1.
- Update `@shivaedev/form` from 0.19.0 to 0.19.1.
- Update `@shivaedev/identity` from 0.30.1 to 0.30.2.

## 0.46.1 - 2026-11-07

### Changed

- Update `@shivaedev/identity` from 0.30.0 to 0.30.1.

## 0.46.0 - 2026-11-06

### Breaking

- Live query screens receive server-pushed values. Remove `SessionBoundary.liveCoalesceWindow` and `QueryOptions.coalesceWindow`; server coalescing applies automatically.

## 0.45.1 - 2026-11-06

### Changed

- Update `@shivaedev/identity` from 0.29.1 to 0.29.2.

## 0.45.0 - 2026-11-06

### Added

- Expose `useQuery().stale` while retained data waits for a fresh result. Session disposal clears all retained results.

### Breaking

- Completed route loaders release their execution mount and use the same bounded result retention as component reads. Loaders revisiting a kept result return it immediately; component mounts revalidate while showing that stale value.

## 0.44.2 - 2026-11-06

### Changed

- Live screens and route loaders consume the subscription's first result without a separate query request.

## 0.44.1 - 2026-11-05

### Changed

- Update `@shivaedev/contract` from 0.39.0 to 0.40.0.
- Update `@shivaedev/identity` from 0.27.0 to 0.28.0.

## 0.44.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together. `clientCrypto` provides `SecureRandom` and `Digest` from `effect/crypto` instead of `Crypto`, and `useNewId` needs an atom runtime with `SecureRandom`. Replace `Crypto.Crypto` in handler and runtime types with those services.

## 0.43.0 - 2026-11-05

### Added

- `SessionBoundary` accepts a native atom `runtime` for its session-recheck retry loop. Supply a runtime carrying the story Clock to drive recovery backoff without real waits.

### Fixed

- Story examples use the controlled clock.

### Breaking

- Remove `internal/` from module imports, including imports of its adapters.

## 0.42.0 - 2026-11-05

### Added

- Let `useUndoableChange` build an inverse command input from the successful result with `undoInput`, carrying per-row versions or an undo token for batch changes. Existing single-row versioned calls keep working unchanged.
- Expose the immediate `waiting-for-connection` status through `useConnectionStatus` while a bound command waits, keeping actions pending until delivery or the typed connection timeout.
- Provides `useDebouncedValue` and cancellable `useDelay` hooks on the atom runtime's Effect Clock. Pending timers count as observed atom work for screen settlement and cancel on unmount.

### Fixed

- Editors preserve keys omitted during save normalization, and create forms preserve omissions through reset.

### Breaking

- `useConnectionStatus` can return `waiting-for-connection`. Render it as a reconnect notice while the action remains pending.

## 0.41.2 - 2026-11-04

### Changed

- Update `@shivaedev/identity` from 0.26.0 to 0.26.1.

## 0.41.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.41.0 - 2026-11-04

### Added

- Add `useUndoableChange` for versioned commands: capture an inverse payload, guard Undo with the returned version, keep the latest removal notice across reordered replies, preserve typed results and hold deployment updates while writes are pending.
- `SessionBoundary` accepts a session-check Effect, retries failed checks with exponential backoff, and retries immediately on online or foreground events. Its optional `signOut` atom holds the signed-in tree until the auth owner reports signed out.

### Fixed

- Socket transport failures no longer request a session check; typed authentication refusals still do.

## 0.40.0 - 2026-11-04

### Added

- Activate staged updates while hidden once registered blockers release, and expose an application-owned reload action when activation is unavailable or blocked.
- Provide `useNewId` and `useClock` callbacks backed by atom runtime Crypto and Clock services, plus a Web Crypto client layer.
- Add `usePromiseAction` to dispatch promise calls with native action state, `UnknownError` failures by default and an optional typed rejection mapper.

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.39.0 - 2026-11-04

### Added

- `useConnectionStatus(client)` exposes one debounced `live | reconnecting` status across every binding on a client.
- Query state exposes `refusal` separately from RPC transport failures, keeping retained data available during socket recovery. `QueryView` reports refusals through its failure slot while keeping transport causes available on the query.

### Fixed

- Session boundaries mount nested live bindings and apply the session coalescing window to them.

### Breaking

- `QueryView` calls its failure renderer only for refusals. Read `query.cause` for transport diagnostics and use the client connection status for a shared reconnecting notice.

## 0.38.1 - 2026-11-04

### Changed

- Update `@shivaedev/access` from 0.4.1 to 0.4.2.
- Update `@shivaedev/contract` from 0.33.1 to 0.34.0.
- Update `@shivaedev/errors` from 0.7.0 to 0.8.0.
- Update `@shivaedev/form` from 0.14.0 to 0.15.0.
- Update `@shivaedev/identity` from 0.22.1 to 0.23.0.

## 0.38.0 - 2026-11-03

### Fixed

- Keep mounted action controls pending when their command changes until the outgoing request settles. Show only the current command's result, data and cause for both native-atom and runtime actions.

### Breaking

- The runtime overload of `useAction` uses its `run` function as the command identity. Pass the stable bound command function directly, or memoize a wrapper with `useCallback` or `useMemo`, so rerenders of the same command retain its state. Completion callbacks still use the latest committed props.

## 0.37.0 - 2026-11-03

### Added

- Editors and create forms attach observed draft storage to the form atoms' lifetime.

### Fixed

- Completing an older submission preserves newer shared draft input and local edits in progress.

## 0.36.0 - 2026-11-03

### Breaking

- React hooks under `@shivaedev/react/internal/` now live under `@shivaedev/react/internal/adapters/`. Change imports of `useLatestCallback.ts`, `useNoticePublisher.ts`, `usePermissionFailure.ts`, `useQueryNotice.ts` and `useSubmissionCallbacks.ts` to that directory; their exports and behavior are unchanged.

## 0.35.0 - 2026-11-03

### Added

- Session boundaries mount every API declared with contract's `composeBindings`, including APIs nested inside feature modules, and apply the session's live coalescing window to each binding.
- Accept and forward form's `requiredMessages`, `checks`, `debounce` and `arrayKeys` in editor, create and submission configurations, preserving encoded field types and runtime service requirements.

### Fixed

- Keep a failed route's query in its registry until its own retry refreshes it or the route leaves, so refreshing another query cannot recover the failed route.
- Mounted session queries refresh after worker writes, and a denied recheck reaches the query as `QueryReadDenied`.

### Breaking

- The `internal/liveBindings.ts` module is removed. Consumers that imported it must import `liveBindings` from `@shivaedev/contract/composeBindings.ts` instead.
- `useEditor` and `useCreate` require explicit draft storage alongside time. Acquire `persistence` with form's `draftPersistence` Effect from `@shivaedev/form/adapters/draftPersistence.ts`, provide `browserDraftStorage` from `@shivaedev/form/adapters/browserDraftStorage.ts`, and pass `persistedDraft: { key, ...persistence }`.
- Import `authCall` and `AuthActionResult` from `@shivaedev/identity/client/adapters/authCall.ts` instead of `@shivaedev/react/client/authAction.ts`. Import `AuthFailure` from `@shivaedev/identity/client/AuthFailure.ts` and the `AuthFailureCode` schema and type from `@shivaedev/identity/client/AuthFailureCode.ts`.
- React's `authAction` now accepts an input-to-Effect function: replace `authAction(runPromise)` with `authAction(authCall(runPromise))` using identity's bridge. React's `authQuery` also accepts an input-to-Effect function: wrap the Promise reader with `authQuery` from `@shivaedev/identity/client/adapters/authQuery.ts` before passing it to React's atom family.
- React's `authSession` now accepts a session Effect: wrap the Promise reader with `authSession` from `@shivaedev/identity/client/adapters/authSession.ts` before passing it to React's session atom. Import `SessionWithPermissions` from that identity adapter instead of React's session module. `AuthSession<A, E>` now exposes exactly `E`; include `AuthUnavailable` in `E` when explicitly annotating an identity-backed session.
- Import the `PermissionSession` schema and type from `@shivaedev/identity/PermissionSession.ts` instead of `@shivaedev/react/permissions.ts`. Import `can` from `@shivaedev/react/can.ts` instead of `@shivaedev/react/permissions.ts`. The removed exports have no compatibility aliases.

## 0.34.0 - 2026-11-02

### Breaking

- Import `AtomServices` from `@shivaedev/react/AtomServices.ts` instead of the removed `@shivaedev/react/fieldRejection.ts` module.
- Import `queryRoute` from `@shivaedev/react/adapters/queryRoute.ts` instead of `@shivaedev/react/queryRoute.ts`.
- Import `permissionGuard`, `PermissionGuardOptions` and `PermissionGuardContext` from `@shivaedev/react/adapters/permissionGuard.ts` instead of `@shivaedev/react/permissionGuard.ts`.
- Import `PermissionBoundary`, `PermissionBoundaryError`, `PermissionBoundaryProps` and `useCan` from `@shivaedev/react/adapters/permissionBoundary.ts` instead of `@shivaedev/react/client/permissionBoundary.ts`.
- Import `screenPending` and `ScreenPendingOptions` from `@shivaedev/react/adapters/screenPending.ts` instead of `@shivaedev/react/client/screenPending.ts`.
- Import `useSignOut` from `@shivaedev/react/client/adapters/useSignOut.ts` instead of `@shivaedev/react/client/useSignOut.ts`.
- Direct imports of `useLoaderHandoff` move from `@shivaedev/react/internal/useLoaderHandoff.ts` to `@shivaedev/react/adapters/useLoaderHandoff.ts`. Direct imports of `keepLoaderQuery`, `acceptLoaderQuery` and `pendingLoaderQuery` move from `@shivaedev/react/internal/queryHandoff.ts` to `@shivaedev/react/adapters/queryHandoff.ts`.
- Import `Forbidden` and `ForbiddenProps` from `@shivaedev/react/adapters/Forbidden.ts` instead of `@shivaedev/react/client/Forbidden.ts`.

## 0.33.0 - 2026-11-02

### Added

- Form and React submission configurations accept a `savedValues` mapping to normalize a successful submission against its captured baseline while retaining later field edits.
- Return a `useRetry` hook from `queryRoute` so a route's error component can refresh its query and render a successful result without rebuilding the query or replacing the surrounding shell.
- Accept optional `redirects.signedOut` and `redirects.refused` callbacks for native typed TanStack redirects. Signed-out redirects can preserve the full return location with `signInSearch`; refused reads handle both `Forbidden` and `QueryReadDenied`.

### Fixed

- Editors preserve newer received baselines when an earlier save completes, and merge normalized saved fields without erasing later edits.
- Create forms retain optional keys removed while a submission is in flight when resetting their inputs.
- Keep live coalescing overrides owned by each query reader, so removing a reader restores the remaining reader's override. Clearing a session's live coalescing override restores the binding's original window.

### Breaking

- Direct callers of `@shivaedev/react/client/mountLive.ts` now run `mountLive(client, window)` as an Effect requiring `AtomRegistry.AtomRegistry`, instead of passing the registry as its first argument. Provide the registry with `Effect.provideService(AtomRegistry.AtomRegistry, registry)` and call the returned cleanup when the reader unmounts.
- Direct calls to the loader returned by `queryRoute` now require `location` alongside `abortController`, context, deps and params. Pass the native TanStack loader context, or add the requested location to a custom loader invocation.

## 0.32.0 - 2026-11-01

### Added

- React exposes an Effect `PermissionSession` schema alongside its inferred session type, using access's shared permission codec.
- React session reads expose typed permission grants while preserving provider fields.
- React supplies `Forbidden` with a router link back to an allowed route, and `PermissionBoundaryError` for route failures inside the router.
- Identity's `betterAuthMount` accepts `onPasswordReset`, an Effect callback that runs with the host's context and composes after Better Auth's native reset callback.
- React's `permissionGuard` accepts `hidden: true` to render TanStack Router's not-found page when a signed-in viewer lacks a required permission.

### Breaking

- React's `authSession` now requires a nullable session with a `user` object and validates its permission grants. Use `authQuery` for reads of other payload shapes; remove application session permission decoders when using `authSession`.
- `PermissionSession` is now a schema-derived type. Extend it with an intersection or an application interface rather than module augmentation.

## 0.31.1 - 2026-11-01

### Changed

- Update `@shivaedev/access` from 0.3.4 to 0.3.5.
- Update `@shivaedev/contract` from 0.30.0 to 0.30.1.
- Update `@shivaedev/errors` from 0.4.0 to 0.4.1.

## 0.31.0 - 2026-11-01

### Added

- Export Effect logs as trace events and ErrorReporter reports as error spans through the redacting Railway OTLP pipeline in appHost and worker Layers.
- Mount a same-origin browser error reporting route in appHost, with server redaction, bounded reports and per-client rate limiting.
- Generated starters enable Railway manual tracing for web and worker services and mount browser reporting by default.
- Add useBrowserErrors to forward uncaught browser errors and unhandled rejections to the host, removing listeners on unmount.

### Fixed

- Mask complete RPC payload annotations before exporting logs and error reports, keeping sensitive error values out of Railway diagnostics even when the request uses public field names.

## 0.30.1 - 2026-10-31

### Changed

- Update `@shivaedev/access` from 0.3.3 to 0.3.4.
- Update `@shivaedev/contract` from 0.29.0 to 0.30.0.
- Update `@shivaedev/errors` from 0.3.0 to 0.4.0.

## 0.30.0 - 2026-10-31

### Added

- `migrateBetterAuth` runs Better Auth schema migrations using the database from Effect's SQL service. Applications pass auth configuration without a database pool.

### Fixed

- Generated applications start with no quality baseline and rely on the jobs package’s peer installation of `pg-boss`.
- Loaded editors construct their form from the supplied row without an unreachable synchronous guard.

### Breaking

- `registerAdmin` reports missing or extra page handlers as defects when its handler Layer is built. Consumers that catch synchronous registration errors must instead observe Layer acquisition failures.

## 0.29.0 - 2026-10-31

### Added

- React query hooks, including `useLoaderQuery` and loader-backed editor queries, expose `denied` for a `QueryReadDenied` refusal so screens can replace retained data.

### Changed

- A `$changes` batch remains all-or-nothing: one denied query rejects or ends live updates for the whole batch. Split queries with independent permissions into separate `$changes` requests; automatic bound queries already subscribe separately.

### Fixed

- Live queries refused with `QueryReadDenied` remain refused through matching invalidations and resume events until their input or viewer changes. They stop automatic subscription attempts and refused reads.
- `queryRoute` sends read denials to the route's not-found component, just like missing records.

## 0.28.0 - 2026-10-31

### Added

- `SessionBoundary` accepts `redirectTo` and an optional `navigate` callback to continue sign-in through a same-origin URL replacement after unmounting the signed-out tree and before mounting the signed-in tree. Unsafe targets fall back to `/`.
- `authSession` exposes a Better Auth read as a native query atom and an Effect that refreshes and awaits its settled result, so user mutations keep their loading state until session data is current.
- React's `permissionGuard` accepts `staticData.signedIn: true` for routes that require a session without a permission grant. Signed-out viewers use the existing sign-in redirect and return location; undeclared routes remain public and matched permission requirements still apply.

### Changed

- Generated starters import schedule definitions and the default queue client factory from their defining modules.
- Generated apps declare the notes routes as signed-in-only and install `permissionGuard` once at the root, redirecting signed-out viewers before loading notes.

### Fixed

- Query, save, command, loader and live connection failures share one session recheck decision, including identity's native `Unauthorized` errors.
- Report exported type aliases of imports, value aliases with `typeof` annotations or local const chains, object facades and unchanged forwarding functions, with repairs naming their defining modules. Keep wrappers that transform inputs, add steps, supply defaults or declare overloads.
- Generated apps let the boundary hand off sign-in navigation and identify cookie sessions by user id, preserving signed-in screen state when a session rotates after a password change.
- Carry the original `NotFound` query rejection in TanStack Router's not-found `data` so a shared root screen can display its server message and typed fields while route-level not-found screens keep precedence.

### Breaking

- React recognizes session rechecks, permission failures and missing routes through the shared error classes. Fail with `Unauthorized`, `Forbidden` and `NotFound` from `@shivaedev/errors/taxonomy.ts` instead of objects or local classes with matching tags. Replace `isUnauthorized` imports from React's `client/resultState.ts` with the taxonomy guard; for a cause, use `Option.exists(Cause.findErrorOption(cause), isUnauthorized)`.
- `authQuery` and `authSession` fail rejected promises with `AuthUnavailable` from `@shivaedev/errors/taxonomy.ts`. Replace `AuthActionUnavailable` imports and error annotations with `AuthUnavailable`, and read its `message` instead of `cause`.
- Quality: the gate now rejects imported second names even when they use type aliases, value annotations, object facades or forwarding functions. Import from the defining module and remove the second name; existing facade debt can be recorded at adoption. Import `USAGE` from `cli/messages.ts` instead of `cli/args.ts`.
- Jobs: import `defaultClientFactory` from `@shivaedev/jobs/server/defaultClientFactory.ts` instead of `server/client.ts`. Import `defineSchedule` from `@shivaedev/jobs/server/defineSchedule.ts` instead of `server/definition.ts`. The removed `server/internal/nativeClient.ts` and `server/internal/scheduleDefinition.ts` exports migrate to those same modules as `defaultClientFactory` and `defineSchedule`. The default factory now exposes its native pg-boss return type; type custom factory mocks against `PgBossClient` or `PgBossClientFactory` from `server/client.ts`.
- React: import `resumeSignal`, `ResumeOptions`, `ResumeSource` and `ResumeWindow` from `@shivaedev/contract/resume.ts`; `@shivaedev/react/resumeSignal.ts` is removed.
- Work Board: import `Identity` from `path/Identity.ts`, view state helpers from `browser/views/state.ts`, `isMarkdown` from `path/isMarkdown.ts`, and `processes` from `server/processOwnership.ts`. The forwarding `server/views/state.ts` and `server/integration/processes.ts` modules are removed. Replace the removed `attention` facade with imports of `managedRequestReceipt` from `server/attention/managedRequestReceipt.ts`, `attentionProjection` from `server/attention/projection.ts`, and `RequestReceipt` from `attention/RequestReceipt.ts`. Replace the removed `publication` facade with direct imports from `server/responses/publicationDirectory.ts`. Import `Changes` from `server/files/changes.ts`, `MarkdownFile` from `server/files/list.ts`, `Snapshot` from `server/search/snapshot.ts`, metadata document/model/diagnostic/parsed types from `integration/metadata.ts`, `InboxProjection` from `browser/views/schema.ts` instead of `AttentionProjection`, `SourceFailure` from `diagnostics/source.ts`, and `WorkspaceOptions` from `server/workspace.ts` instead of the integration facades. Metadata types are also removed from `server/metadata/model.ts` and `server/metadata/parse.ts`; import them from `integration/metadata.ts`.
- Work Fleet: import `WAIT_EXIT`, `WaitState`, `WaitOutcome` and `settled` from `host/waitOutcome.ts` instead of `host/wait.ts`; import `fleetRecords` from `fleetRecords.ts` instead of `operations.ts`.

## 0.27.0 - 2026-10-31

### Added

- `@shivaedev/react`: `queryRoute` passes the loader's router context to its query factory alongside params and validated search. Annotate `context` with the parent route's `types.allContext` to read declared clients and viewer state with type checking.

### Changed

- `@shivaedev/create-app`: generated starter routes read clients and session state from native router context instead of taking them as route factory parameters.

## 0.26.0 - 2026-10-31

### Added

- Screen kits can build a screen driver's `pending` signal with `screenPending({ router })` from `client/screenPending.ts`, which reads the `AtomRegistry` from the environment: it reports pending while a read `AsyncResult` is waiting or the TanStack router is loading a route, and ignores results left waiting by unmounted components.

### Breaking

- `loadQuery` moved from `@shivaedev/react/loadQuery.ts` to `@shivaedev/react/adapters/loadQuery.ts`, beside the other bridges from outside libraries into Effect. Change the import path; the function and its behavior are unchanged.

## 0.25.0 - 2026-10-30

### Added

- `authCall` turns a Better Auth client callback into an input-taking Effect for form `onSubmit` handlers.

### Breaking

- `authAction` now fails with `AuthFailure`. Map its closed `code` union to application text instead of reading raw Better Auth error fields or HTTP statuses. Core Better Auth codes pass through; code-less rate limiting becomes `RATE_LIMITED`, and unsupported codes and rejected promises become `UNKNOWN`. Read the original error from `cause`. Replace action error annotations that include `AuthActionUnavailable` with `AuthFailure`; `authQuery` retains its existing failures.

## 0.24.0 - 2026-10-30

### Added

- `useLoaderQuery` accepts the shared query options, including `coalesceWindow`, so loader-backed screens can configure live refetches directly.
- `NoticeHost` accepts an optional `runtime` and runs notice expiry as an Effect sleep on that atom runtime's `Clock`, so a story's `TestClock` drives expiry. Without it, expiry uses Effect's default clock as before.

## 0.23.2 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.23.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.23.0 - 2026-10-30

### Added

- Expose the native submission `cause` on `useEditor`, `useCreate` and `SaveState` so applications can render failures that include defects.
- Export modules under `internal/` in `contract` and `react` and `server/internal/` in `jobs` through the existing `.ts` wildcard, so consumers can import those modules directly by their file paths.
- Access exports the `Permission` Schema and derives its type from it. Role resolution and identity session decoding use that Schema.
- Access exports `forbidden(permission)` and `unauthorized()` from `refusal.ts` for consistent permission refusals.

### Changed

- Generated applications import React test helpers from their existing `@shivaedev/test-story` development dependency.

### Fixed

- Work Board reads draft timestamps and expiry through its form client’s runtime Clock.
- Ignore repeated sign-out dispatch while sign-out is pending.
- Generated apps send an explicitly signed-out visitor to sign-in when the replacement session receives `Unauthorized` from the notes route.

### Breaking

- Persisted drafts require a `now: () => number` callback in core forms, `usePersistedDraft`, `useEditor` and `useCreate`. Capture `Clock.Clock` in the application’s Effect setup and pass `now: () => clock.currentTimeMillisUnsafe()` so timestamps and expiry follow that clock, including TestClock in stories.
- Form no longer exports the identity cast helpers `holder`, `fieldOf`, `choicesOf` or `checkOf` from `shape.ts`, or `keySelector` from `paths.ts`. Use declared reference, field, check and selector types directly; get field refs and choices through the form’s typed `field` and `choices` methods.
- `useSignOut` stops follow-up navigation on component unmount or registry disposal. Keep the component mounted until the request completes, or let the replacement session's route policy navigate to sign-in when a session refresh unmounts it first.
- Move the React test helpers to `@shivaedev/test-story/client/react.ts`. Replace imports from `@shivaedev/react/client/testing.ts` with this path for `render`, `eventually`, `captureReactWarnings`, `expectNoReactWarnings` and their types. Add `@shivaedev/test-story` as a development dependency and install its React helpers' optional peers `react`, `react-dom` and `@effect/atom-react` when using them. React no longer brings `@shivaedev/test` into applications as a runtime dependency.
- Access, identity and React now share access's grant evaluator: an `any` grant covers an `own` check for the same permission name. An `own` grant still cannot cover an `any` check. Applications that need separate capabilities must declare separate permission names; record ownership checks still belong in `canAccess` or `requireAccess`.
- Replace `Access.requirePermission(user, permission)` with `requirePermission(yield* Access.resolve(user.role), permission)` from `@shivaedev/access/requirePermission.ts`. The new function takes a signed-in user; reject an absent session with `unauthorized()` from `@shivaedev/access/refusal.ts` before resolving its role. `requireAccess` continues to handle signed-out users itself.
- Replace identity's `requirePermission(permission)` with access's `requirePermission(yield* SessionUser, permission)`. There is no identity re-export. Admin's built-in handlers use this shared enforcement.
- Access's `requireAccess` now uses the shared permission refusal message, `Permission required: <name> (<strength>)`, instead of `Access denied: <name>`. Consumers should branch on the `Forbidden` tag.

## 0.22.1 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.
- Keep sign-out requests and their sign-in redirects alive when the session boundary replaces its subtree before the response arrives.

## 0.22.0 - 2026-10-29

### Added

- Forwarding proxy fixtures relay WebSocket upgrades, including the same origin and trusted proxy headers as HTTP requests. Existing proxy URLs also work for socket clients.

### Breaking

- Contract clients use Effect RPC over a shared WebSocket by default. Replace `httpClient`, `transformClient` and `serialization` client options with a native `protocol` Layer for custom transports. Node clients can supply upgrade `headers` and a `webSocketConstructor` Layer; browsers use their session cookie automatically.
- Mounting a bound query subscribes before its first authorized read; unmounting releases its subscription. Use `live: false` when binding an ordinary client without subscriptions. Query preparation alone no longer opens a change stream.
- Hosts serve live subscriptions on the WebSocket upgrade at the RPC path. Move HTTP `$changes` consumers to Effect RPC's socket protocol; the POST route serves ordinary RPC only. Configure development proxies to forward WebSocket upgrades.
- React session boundaries bind shared sockets to the identified session, so replacing an account upgrades with its current cookie. They also ask the auth owner to recheck when the live socket closes. Keep `recheck` safe to call after a network interruption; the auth owner still decides whether the session ends.

## 0.21.1 - 2026-10-29

### Changed

- Release with updated workspace dependencies.

## 0.21.0 - 2026-10-28

### Added

- `@shivaedev/contract/bind.ts` builds a bound HTTP RPC client and atom runtime from a contract and URL, with an inferred request transform for cookies or bearer tokens.
- `@shivaedev/react/client/useNow.ts` exports `useNow(interval, runtime?)` to render the runtime's Effect clock and refresh on the requested interval, including with TestClock.
- `useSignOut` coordinates explicit sign-out with TanStack Router so `permissionGuard` and `signInSearch` omit the return target during the following session refresh.
- `authQuery` turns Better Auth reads into input-keyed native query atoms, preserving typed auth errors, mapping rejected promises to `AuthActionUnavailable`, and aborting pending requests when their readers unmount.

### Fixed

- Session boundaries deliver the latest committed `recheck` to query, action and save hooks without repeating a refused result when the callback changes identity.

## 0.20.0 - 2026-10-27

### Added

- Read session grants with `can` and `useCan`, guard TanStack routes with `staticData.permission` and `permissionGuard`, and render one `PermissionBoundary` fallback for refused routes and forbidden queries. Signed-out route visits redirect to the application's sign-in path with their return location.

## 0.19.0 - 2026-10-27

### Breaking

- Rename `@shivaedev/effect-react` to `@shivaedev/react`. Change dependency declarations and imports from `@shivaedev/effect-react/...` to `@shivaedev/react/...`; module paths inside the package are unchanged.

## 0.18.1 - 2026-10-26

### Changed

- Release with updated workspace dependencies.

## 0.18.0 - 2026-10-25

### Added

- Pass the session-owned native registry as the second argument to `SessionBoundary.connect`, allowing session-scoped contracts to bind before screens render. Session replacement and sign-out release their private tracking, live registrations and pending refreshes; existing one-argument callbacks continue to work.

## 0.17.0 - 2026-10-25

### Added

- `bind` accepts an optional `resume: ResumeSource` to reopen and reconcile automatic live subscriptions from application lifecycle events alongside the browser defaults. Registry disposal unsubscribes the source.
- React automatic session subscriptions use the same source supplied to `bind` in `SessionBoundary.connect`, so native shells can reconcile live query screens from their own lifecycle events.

## 0.16.0 - 2026-10-25

### Added

- Add an optional session notice host with application-rendered controls, dismissal, expiry and native action status. Queries, command Effects and form submissions can supply notice descriptors; Undo runs an application Effect with its own payload and expected version, keeps conflicts on that action, and releases entries and pending actions when their notice or session ends.

## 0.15.0 - 2026-10-25

### Added

- Add stateless `QueryView` renderers for loading, successful content and typed query rejections with native refresh. Failed refreshes keep successful content mounted, while defects reach the application's error boundary.
- `@shivaedev/effect-test` readiness retries accept `timeout` and `wait` options. A timeout preserves the final typed failure; a custom wait lets adapters settle observable work through the same retry engine.

### Breaking

- `@shivaedev/effect-react/client/testing.ts` now returns an Effect from `eventually(assert)`. Replace `yield* Effect.promise(() => eventually(assert))` with `yield* eventually(assert)` in stories and Effect tests, or replace `await eventually(assert)` with `await Effect.runPromise(eventually(assert))` in async tests. Assertions wait inside React `act` in live time, including under TestClock. Timeout errors include elapsed milliseconds and the last assertion message, with the assertion error as their `cause`.

## 0.14.0 - 2026-10-25

### Added

- `useAction(runtime, run, options?)` runs optional `onSuccess(value, input)` and `onFailure(error, input)` callbacks inside each command invocation using the latest committed callbacks. Native atoms retain execution, interruption and aggregate state; `concurrent: true` allows overlapping commands. Bound commands keep their own invalidation without waiting for refetches, Unauthorized failures request one session recheck per invocation, and session replacement discards outgoing feedback. The existing atom overload remains available.

## 0.13.0 - 2026-10-25

### Added

- `queryRoute` supplies TanStack Router query loaders and search dependencies, mapping `NotFound` rejections to the route's not-found component.

### Changed

- Generated starter notes routes use query loaders and show a not-found screen for missing notes, with a link back to the list.

## 0.12.5 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.12.4 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.12.3 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

### Fixed

- Call the latest create, save and field-rejection callbacks across React renders while preserving the draft. Replace forms when their schema or runtime identity changes, and document which options are captured for a form lifetime.

## 0.12.2 - 2026-10-24

### Changed

- Align published dependency and peer pins and the generated starter with React and React DOM 19.3.1, TanStack Router 1.170.45, Better Auth 1.7.10, happy-dom 21.0.3 and Vitest 5.0.5. The starter also uses pg-boss dashboard 1.12.1.

## 0.12.1 - 2026-10-21

### Changed

- Release with updated workspace dependencies.

## 0.12.0 - 2026-10-19

### Added

- Choose a live changed-hint coalescing window per bound query with React's `useQuery(atom, { coalesceWindow })`, keeping the session window as the default. Queries over one connection refetch on their own schedules; changing the option does not reconnect or refetch queries.
- Configure a bound query's window through its registry with `queryCoalesceWindow(query)` from `@shivaedev/effect-contract/queryCoalesceWindow.ts`.

## 0.11.1 - 2026-10-19

### Fixed

- Recheck the session when an automatic live connection fails with `Unauthorized`, so `SessionBoundary` shows its signed-out content without another query read, stops reconnecting while signed out and restores live updates after sign-in.

## 0.11.0 - 2026-10-19

### Added

- Coalesce live changed hints over a default 20 ms window, with one follow-up read when hints arrive during an in-flight refetch. Configure `live()` with `coalesceWindow`, or set its returned `coalesceWindow` atom; zero retains immediate invalidation. Reconciliation stays immediate.
- Configure automatic live connections per React `SessionBoundary` with `liveCoalesceWindow`.

## 0.10.2 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.10.1 - 2026-10-19

### Fixed

- Wait for an active query loader before a newly mounted `useLoaderQuery` screen renders, so links to cached routes after invalidation show the changed data on their first render. Already mounted screens keep their data during refreshes.

## 0.10.0 - 2026-10-19

### Added

- effect-react exports `actionTrace(effect, name?)` from `actionTrace.ts` to group an action's RPC Effects under a fresh trace. Editor saves and create submissions automatically group their save Effects in a `ui.submit` trace. Native HTTP RPC clients send W3C trace context through the host to SQL and job enqueueing; pg-boss worker attempts retain their separate, linked traces.

### Fixed

- Platform appHost preserves incoming W3C `traceparent` context for RPC handling even without an installed tracer or exporter. Request ids stay annotated on the RPC span.

## 0.9.0 - 2026-10-19

### Added

- `captureReactWarnings` in `client/testing.ts` acquires a scoped, silent capture for story kits. Its `ReactWarnings` handle reads console calls and unexpected caught React errors as a `ReactWarningsReadout`, excludes declared caught errors, and restores `console.error` on scope closure, including failed stories. `expectNoReactWarnings` uses the same capture mechanism.

## 0.8.0 - 2026-10-18

### Added

- Session boundaries mount automatic live connections on bound contract APIs returned by `connect`, either directly or as properties such as `client.api`. Connections follow the session registry lifetime and query keys. `client/mountLive.ts` also exports `mountLive(registry, client)`, returning the release function for a custom owner.

### Breaking

- `SessionBoundary` now connects live queries automatically when its client contains a contract binding. Remove application `live()` calls and connection mounts; serve the contract through a Platform database host with NDJSON serialization.

## 0.7.0 - 2026-10-18

### Added

- Pass React's `RootOptions` to test `render(node, options)`, including `onCaughtError`, `onUncaughtError` and `onRecoverableError`.
- Declare expected boundary errors with `expectNoReactWarnings().expectCaughtError(predicate)`, using its returned `onCaughtError` handler in `render`. Unexpected caught errors, console errors, React warnings and missing expected errors still fail the guard.
- `useLoaderQuery(atom, routeLoaderData)` and `LoadedQueryState` expose loaded query data directly and retain the last value during refetches, without an Initial result or per-screen loading branch.
- `useEditor({ ...config, loaded: routeLoaderData })` and `LoadedEditor` provide a defined form and direct query data for loader-backed editors.
- `usePendingCommand`, `PendingCommandOptions` and `PendingCommandState` from `client/pendingCommand.ts` expose a command's wanted display value while it runs and its watched queries refetch, then adopt the server value. Typed command failures revert the display and remain in the native action result.
- Bind independently controlled list rows to separate native action atoms with `Atom.family`, so a typed rejection on one row leaves another row's pending display intact.

### Fixed

- Keep loader queries mounted until a component subscribes or their route owner aborts, so delayed route mounts share the loader's execution. Give SessionBoundary registries the same idle window as atom-react's default registry; unread results are released when their route owner ends.

## 0.6.0 - 2026-10-18

### Added

- `authAction` in `client/authAction.ts` binds Better Auth client promises to native action atoms for `useAction`, with pending state and typed returned failures. Rejected promises fail with the exported `AuthActionUnavailable` error; `AuthActionResult` describes the structural client result.

## 0.5.1 - 2026-10-18

### Fixed

- Route loaders and `loadQuery` recheck the owning `SessionBoundary` session once when a query fails with `Unauthorized`, so sign-in redirects can see an ended session.

## 0.5.0 - 2026-10-18

### Breaking

- Modules are named in camelCase: `field-rejection.ts` becomes `fieldRejection.ts`, and `resume-signal.ts` becomes `resumeSignal.ts`.
- Every module's import path is now its path under `src/`. `router.ts` becomes `loadQuery.ts`; `create.ts`, `editor.ts` and `testing.ts` move under `client/`; `result-state.ts`, `save-state.ts` and `session-boundary.ts` become `client/resultState.ts`, `client/saveState.ts` and `client/sessionBoundary.ts`.

## 0.4.1 - 2026-10-17

### Fixed

- Align the published contract dependency with the current framework release.

## 0.4.0 - 2026-10-13

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/atom-react` 4.0.4 alongside it, and Vitest 5 for the test helpers.

## 0.3.0 - 2026-10-13

### Added

- `useEditor` and `useCreate` accept opt-in `persistedDraft` settings with application keys, storage and bounds. They inherit `SessionBoundary` ownership, which drops tracked drafts when the session changes or ends, including drafts from unmounted screens.

### Changed

- Include `@shivaedev/effect-form` as a workspace dependency for shared draft ownership at the session boundary.

### Fixed

- Reconcile `SessionBoundary` draft ownership when a session replacement commits. A suspended, canceled transition preserves the visible session's draft and future persistence; committed replacements also clear old drafts while Activity is hidden.

## 0.2.2 - 2026-10-12

### Added

- Publish `@shivaedev/effect-react/testing.ts` with `render`, `Rendered`, `eventually` and `expectNoReactWarnings` for happy-dom render tests using native atom registries and test RPC layers. `render` exposes its registry, supports rerendering and releases its root, registry and container on unmount. React DOM and Vitest are optional peers needed by the testing entry.
- Add opt-in `useQuery(atom, { keepPreviousData: true })` to retain the last successful value while a changed query payload loads or fails. Query identity changes still reset displayed data by default, and registry changes clear it even with retention enabled. Native results, typed failures and interruption remain visible.
- `@shivaedev/effect-react/router.ts` exports `loadQuery(registry, atom, loaderContext)` for TanStack Router loaders. It reads contract query atoms in the application's shared registry, throws typed failures as their original tagged errors, and releases an aborted loader's subscription. TanStack Router is an optional peer.

### Changed

- Document the package's purpose, native atom mental model, query/action usage, session ownership and editor/create workflows; publish the north star and package roadmap with the README.
- Build package JavaScript, declarations and source maps with TypeScript 7.
- The reference PostgreSQL order handlers use the shared server live helper and support composing PostgreSQL change delivery. The reference fixture proves commits from two HTTP server processes and a pg-boss worker, rollback silence, and live resync after listener loss.

### Fixed

- Keep the last successful query value during same-identity refreshes, including live invalidation, and after failed refreshes even when the native result has no retained success. `refreshing` reports pending work alongside displayed data.

## 0.2.1 - 2026-10-05

### Changed

- Delegate the existing `resume-signal.ts` entry to the shared browser-safe implementation in effect-contract. Install that package as a runtime dependency so existing imports keep working; signal types and behavior remain compatible. Work Board can import the shared native implementation without React peers.

## 0.2.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module (`src` under the `source` condition, `dist` otherwise), so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/effect-react`: `@shivaedev/effect-react/result-state.ts` (`ActionState`, `QueryState`, `ResultState`, `isUnauthorized`, `useAction`, `useQuery`), `@shivaedev/effect-react/resume-signal.ts` (`ResumeOptions`, `ResumeSource`, `ResumeWindow`, `resumeSignal`), `@shivaedev/effect-react/session-boundary.ts` (`SessionBoundaryProps`, `SessionBoundary`, `useSessionRecheck`)
  - `@shivaedev/effect-react/form`: `@shivaedev/effect-react/create.ts` (`Create`, `CreateConfig`, `useCreate`), `@shivaedev/effect-react/editor.ts` (`Editor`, `EditorConfig`, `useEditor`), `@shivaedev/effect-react/field-rejection.ts` (`FieldRejection`, `FieldRejectionMapping`, `RejectField`), `@shivaedev/effect-react/save-state.ts` (`SaveState`)

## 0.1.2 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

- Consolidate duplicate test cases around observable package behavior.

- Validate packed consumers and executable bins through the shared workspace gate.

- Replace a JSDoc block with a short reason comment, so the package passes the comment rules of `@shivaedev/quality`.

- Build with the `@shivaedev/quality` tsconfig presets, which target ESNext and allow only erasable TypeScript syntax.

- Type-check with TypeScript 7 only. TypeScript 6 still builds the package.

- Lint and format with the `@shivaedev/quality` Biome preset through `quality lint` at the repository root, which replaces the package's `check` script.

- Run tests through the `@shivaedev/quality` Vitest projects, which take a test's environment from its file name. Type tests are named `*.typecheck.test.ts`.

- Keep `package.json` in sort-package-json key order, checked by `quality lint`.

## 0.1.1 - 2026-09-26

### Changed

- Pin the optional `@shivaedev/effect-form` peer dependency to exactly 0.1.1,
  the version released alongside, instead of `^0.1.0`.

## 0.1.0 - 2026-09-26

### Added

- Add `useEditor`: binds a query atom, schema fields and a save Effect. It
  creates the form when data first arrives, remounts it per query atom, merges
  query refreshes and saved results per field, maps tagged
  `{ _tag, field, message }` rejections (such as effect-contract field
  rejections) onto fields by default and requires `rejectField` when a tagged
  rejection's field type names a field the form lacks, exposes other save
  failures and ignores submits while saving.
- Add `useCreate`: after a successful create it starts a fresh form from the
  initial values, keeping fields edited while the save was in flight.
- Export `useEditor` and `useCreate` from the `@shivaedev/effect-react/form`
  subpath; `@shivaedev/effect-form` (`^0.1.0`) is an optional peer dependency
  needed only by that subpath.
- Add `SessionBoundary`: one credential-bound client and atom registry per
  session generation, remounting its subtree and disposing the registry when the
  session changes or ends. A generation hidden by `<Activity>` renders against a
  fresh registry instead of a disposed one.
- Report `Unauthorized` query/action failures to the boundary's `recheck`
  instead of clearing retained data.
- Add `resumeSignal`, combining visible `visibilitychange`, visible `online` and
  an injectable native resume source for native `Atom.makeRefreshOnSignal` and
  `Atom.swr`.
- Add native atom query and action hooks with retained data, refresh state and
  typed action state.
