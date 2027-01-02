# Changelog

## 0.132.0 - 2027-01-02

### Breaking

- Platform draws every screen with Effect UI, and `@shivaedev/react` is gone. An app that still draws with React stays on the versions it has, which remain on npm, until its screens have moved. Then it removes `@shivaedev/react`, `react`, `react-dom`, `@effect/atom-react`, `@tanstack/react-router`, `@types/react` and `@types/react-dom` from its `package.json` and its workspace file, and deletes every `.tsx` file.
- `@shivaedev/site` is gone. An app that imports `@shivaedev/site/site.css` writes those rules into its own stylesheet and removes the package from its `package.json`.
- `@shivaedev/admin`: `client/adminApp.ts`, `client/screenPage.ts` and the other React pieces under `client` are gone. The area comes with `withAdmin`. `tailwind.css` no longer has the variants `data-horizontal:` and `data-vertical:`; write `data-[orientation=horizontal]:`.
- `@shivaedev/client`: these files served only React and are gone: `AccountCommands.ts`, `AtomServices.ts`, `adapters/rereadFailedQuery.ts`, `boundOperation.ts`, `offlineProtocol.ts`, `pageAnnouncer.ts`, `queriesFailedWith.ts`, `sessionRecheck.ts` and `signInSearch.ts`.
- `@shivaedev/feedback`: `client/FeedbackButton.ts`, `client/feedbackModule.ts` and the other React pieces are gone. Use `feedbackPart`.
- `@shivaedev/form`: what stood directly under `src` for forms with React is gone, such as `form.ts`, `react.ts` and `useFieldAt.ts`. Forms come from `ui/form.ts` and `ui/formFor.ts`. `numberFromInput.ts` is called `NumberFromInput.ts`.
- `@shivaedev/mcp`: `client/consentPage.ts`, `client/connectedAppsPage.ts` and the React views are gone. The pages come from `client/ui`.
- `@shivaedev/native`: `client/NotificationRow.ts`, `client/NotificationSection.ts`, `client/NotificationSettingsRow.ts`, `client/TabBar.ts`, `client/phonesModule.ts` and `client/useNotificationOffer.ts` are gone, and so is `askForPush` of `client/pushPermission.ts`. What stands under `client/ui` takes their place.
- `@shivaedev/photos`: `client/Photo.ts`, `client/PhotoInput.ts` and `client/usePhotos.ts` are gone. What stands under `client/ui` takes their place.
- `@shivaedev/server`: a prerendered page's address names its parameters as `:code`. The form `$code` is no longer understood.

## 0.131.0 - 2027-01-02

### Changed

- Update `@shivaedev/account` from 0.7.2 to 0.7.3.
- Update `@shivaedev/admin` from 0.58.10 to 0.58.11.
- Update `@shivaedev/chat` from 0.2.9 to 0.2.10.
- Update `@shivaedev/client` from 0.14.0 to 0.14.1.
- Update `@shivaedev/contract` from 0.92.3 to 0.92.4.
- Update `@shivaedev/email` from 0.22.11 to 0.22.12.
- Update `@shivaedev/feedback` from 0.4.10 to 0.4.11.
- Update `@shivaedev/form` from 0.38.0 to 0.39.0.
- Update `@shivaedev/github` from 0.34.7 to 0.34.8.
- Update `@shivaedev/identity` from 0.92.1 to 0.92.2.
- Update `@shivaedev/kit` from 0.10.1 to 0.10.2.
- Update `@shivaedev/mcp` from 0.28.10 to 0.28.11.
- Update `@shivaedev/native` from 0.30.0 to 0.31.0.
- Update `@shivaedev/photos` from 0.4.10 to 0.4.11.
- Update `@shivaedev/push` from 0.10.5 to 0.10.6.
- Update `@shivaedev/react` from 0.110.2 to 0.110.3.
- Update `@shivaedev/server` from 0.89.1 to 0.89.2.
- Update `@shivaedev/webhooks` from 0.19.14 to 0.19.15.

### Breaking

- `@shivaedev/native`: A release build that you start with Gradle or Android Studio stops. Make it with `shivaedev-native release android --dry-run`.
- `@shivaedev/form`: A view made with `viewOf` has no third argument. Make it a function that takes what it needs from the page and returns the view: `const lineOf = (products) => viewOf(Line, (line) => […])`. Its `ui` has `h`, `row` and `set`, and no `save`.
- `@shivaedev/form`: A case that asks for nothing is its word alone: write `rest: "Rest"` in place of `rest: ["Rest", () => null]`.
- `@shivaedev/form`: Pairs for a field that may be `null` need one that says what nothing is called, `[[null, "None"], ...pairs]`, and a yes or no that may be `null` needs its three words, `{ false: "No", null: "Not asked", true: "Yes" }`. Before, nobody could take such a choice back, and "not asked" looked like a no.

## 0.130.0 - 2027-01-02

### Changed

- Update `@shivaedev/access` from 0.11.2 to 0.11.3.
- Update `@shivaedev/account` from 0.7.1 to 0.7.2.
- Update `@shivaedev/admin` from 0.58.9 to 0.58.10.
- Update `@shivaedev/calendar` from 0.3.4 to 0.3.5.
- Update `@shivaedev/chat` from 0.2.8 to 0.2.9.
- Update `@shivaedev/client` from 0.13.1 to 0.14.0.
- Update `@shivaedev/contract` from 0.92.2 to 0.92.3.
- Update `@shivaedev/discord` from 0.12.10 to 0.12.11.
- Update `@shivaedev/email` from 0.22.10 to 0.22.11.
- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.
- Update `@shivaedev/feedback` from 0.4.9 to 0.4.10.
- Update `@shivaedev/files` from 0.1.9 to 0.1.10.
- Update `@shivaedev/form` from 0.37.0 to 0.38.0.
- Update `@shivaedev/github` from 0.34.6 to 0.34.7.
- Update `@shivaedev/http` from 0.30.0 to 0.30.1.
- Update `@shivaedev/identity` from 0.92.0 to 0.92.1.
- Update `@shivaedev/jobs` from 0.69.10 to 0.69.11.
- Update `@shivaedev/kit` from 0.10.0 to 0.10.1.
- Update `@shivaedev/mcp` from 0.28.9 to 0.28.10.
- Update `@shivaedev/native` from 0.29.7 to 0.30.0.
- Update `@shivaedev/photos` from 0.4.9 to 0.4.10.
- Update `@shivaedev/push` from 0.10.4 to 0.10.5.
- Update `@shivaedev/rate-limit` from 0.12.4 to 0.12.5.
- Update `@shivaedev/react` from 0.110.1 to 0.110.2.
- Update `@shivaedev/server` from 0.89.0 to 0.89.1.
- Update `@shivaedev/sql` from 0.82.0 to 0.82.1.
- Update `@shivaedev/table` from 0.3.4 to 0.4.0.
- Update `@shivaedev/webhooks` from 0.19.13 to 0.19.14.

### Breaking

- `@shivaedev/native`: `release android` reads the password of the upload key from the Mac's Keychain again, from the same entry as before 0.27: service `<app id>-android-upload`, with the key's alias as the account. Run `sync`, and delete the `.password` file beside your keystore if you wrote one. A release for Android needs a Mac again and stops on Linux.

## 0.129.0 - 2027-01-02

### Changed

- Update `@shivaedev/account` from 0.7.0 to 0.7.1.
- Update `@shivaedev/admin` from 0.58.8 to 0.58.9.
- Update `@shivaedev/calendar` from 0.3.3 to 0.3.4.
- Update `@shivaedev/chat` from 0.2.7 to 0.2.8.
- Update `@shivaedev/client` from 0.13.0 to 0.13.1.
- Update `@shivaedev/contract` from 0.92.1 to 0.92.2.
- Update `@shivaedev/email` from 0.22.9 to 0.22.10.
- Update `@shivaedev/feedback` from 0.4.8 to 0.4.9.
- Update `@shivaedev/form` from 0.36.4 to 0.37.0.
- Update `@shivaedev/identity` from 0.91.0 to 0.92.0.
- Update `@shivaedev/jobs` from 0.69.9 to 0.69.10.
- Update `@shivaedev/kit` from 0.9.0 to 0.10.0.
- Update `@shivaedev/mcp` from 0.28.8 to 0.28.9.
- Update `@shivaedev/native` from 0.29.6 to 0.29.7.
- Update `@shivaedev/photos` from 0.4.8 to 0.4.9.
- Update `@shivaedev/push` from 0.10.3 to 0.10.4.
- Update `@shivaedev/react` from 0.110.0 to 0.110.1.
- Update `@shivaedev/server` from 0.88.1 to 0.89.0.
- Update `@shivaedev/sql` from 0.81.3 to 0.82.0.
- Update `@shivaedev/webhooks` from 0.19.12 to 0.19.13.

### Breaking

- `@shivaedev/form`: A payload with a required `from: Day` and `to: Day` no longer draws two date fields, because they can stand in the wrong order. Write `days: Days` in the payload and `loan.days("When", { today })` in the form, and read `days.from` and `days.to` in the command.
- `@shivaedev/server`: `accountHandOver: FlatHandOver` in a registration becomes `beforeAccountDeletion: handOver`, a function of the person's id. Delete the service around it and its layer, because the function may use everything that the registrations provide.
- `@shivaedev/kit`: On a screen narrower than 40rem notices stand at the top, below the header, and at the edge while a dialog is open. If your CSS moves `.kit-notices`, set both ends, `inset-block: auto 5rem` instead of `inset-block-end: 5rem`, or it stretches over the page. If your header has two rows on a phone, set `inset-block: calc(var(--safe-top) + 7rem) auto` there.

## 0.128.0 - 2027-01-01

### Changed

- Update `@shivaedev/account` from 0.6.6 to 0.7.0.
- Update `@shivaedev/admin` from 0.58.7 to 0.58.8.
- Update `@shivaedev/calendar` from 0.3.2 to 0.3.3.
- Update `@shivaedev/client` from 0.12.0 to 0.13.0.
- Update `@shivaedev/contract` from 0.92.0 to 0.92.1.
- Update `@shivaedev/email` from 0.22.8 to 0.22.9.
- Update `@shivaedev/feedback` from 0.4.7 to 0.4.8.
- Update `@shivaedev/form` from 0.36.3 to 0.36.4.
- Update `@shivaedev/identity` from 0.90.0 to 0.91.0.
- Update `@shivaedev/jobs` from 0.69.8 to 0.69.9.
- Update `@shivaedev/local-postgres` from 0.21.1 to 0.21.2.
- Update `@shivaedev/mcp` from 0.28.7 to 0.28.8.
- Update `@shivaedev/native` from 0.29.5 to 0.29.6.
- Update `@shivaedev/photos` from 0.4.7 to 0.4.8.
- Update `@shivaedev/push` from 0.10.2 to 0.10.3.
- Update `@shivaedev/rate-limit` from 0.12.3 to 0.12.4.
- Update `@shivaedev/react` from 0.109.7 to 0.110.0.
- Update `@shivaedev/server` from 0.88.0 to 0.88.1.
- Update `@shivaedev/sql` from 0.81.2 to 0.81.3.
- Update `@shivaedev/webhooks` from 0.19.11 to 0.19.12.

### Breaking

- `@shivaedev/identity`: Confirming an address is stricter. The link in the mail works where the person is signed in and in the browser that signed up. Anywhere else, such as on a phone after a sign-up on a computer, the person signs in first. The pages of `account` and `react` lead there by themselves. A page of your own for the link handles the new refusal `SIGN_IN_TO_CONFIRM` and leads to `/sign-in?returnTo=` and its own address. A sign-in page of your own keeps `returnTo` in its address and uses `signIn` of `makeAuth().actions`, which takes the link along. A test that opens such a link signed out signs in first.
- `@shivaedev/identity`: `user.changeEmail.updateEmailWithoutVerification` is a type error and has no effect. An address changes once the link that was sent to it is used. Delete the option.
- `@shivaedev/account`: `SignedOutPage` has one more page, `ConfirmEmailSignIn`. A frame that words or draws each page by its name adds it.

## 0.127.0 - 2027-01-01

### Changed

- Update `@shivaedev/access` from 0.11.1 to 0.11.2.
- Update `@shivaedev/account` from 0.6.5 to 0.6.6.
- Update `@shivaedev/admin` from 0.58.6 to 0.58.7.
- Update `@shivaedev/calendar` from 0.3.1 to 0.3.2.
- Update `@shivaedev/changes` from 0.21.0 to 0.21.1.
- Update `@shivaedev/chart` from 0.3.0 to 0.3.1.
- Update `@shivaedev/chat` from 0.2.6 to 0.2.7.
- Update `@shivaedev/client` from 0.11.0 to 0.12.0.
- Update `@shivaedev/contract` from 0.91.1 to 0.92.0.
- Update `@shivaedev/discord` from 0.12.9 to 0.12.10.
- Update `@shivaedev/email` from 0.22.7 to 0.22.8.
- Update `@shivaedev/environment` from 0.5.0 to 0.6.0.
- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.
- Update `@shivaedev/feedback` from 0.4.6 to 0.4.7.
- Update `@shivaedev/files` from 0.1.8 to 0.1.9.
- Update `@shivaedev/form` from 0.36.2 to 0.36.3.
- Update `@shivaedev/github` from 0.34.5 to 0.34.6.
- Update `@shivaedev/http` from 0.29.1 to 0.30.0.
- Update `@shivaedev/identity` from 0.89.1 to 0.90.0.
- Update `@shivaedev/jobs` from 0.69.7 to 0.69.8.
- Update `@shivaedev/kit` from 0.8.1 to 0.9.0.
- Update `@shivaedev/mcp` from 0.28.6 to 0.28.7.
- Update `@shivaedev/native` from 0.29.4 to 0.29.5.
- Update `@shivaedev/photos` from 0.4.6 to 0.4.7.
- Update `@shivaedev/push` from 0.10.1 to 0.10.2.
- Update `@shivaedev/rate-limit` from 0.12.2 to 0.12.3.
- Update `@shivaedev/react` from 0.109.6 to 0.109.7.
- Update `@shivaedev/server` from 0.87.3 to 0.88.0.
- Update `@shivaedev/sql` from 0.81.1 to 0.81.2.
- Update `@shivaedev/webhooks` from 0.19.10 to 0.19.11.

### Breaking

- `@shivaedev/http`: `server/adapters/trustedProxy.ts` is now `server/trustedProxy.ts`. `proxyAddresses`, `proxyMatches` and `ipAddress` are gone. Ask `trustedProxyPeer(trustedProxy)` from the new file whether an address is a trusted proxy, and `ipFromString` from `effect/net/NetAddress` whether a text is an address.
- `@shivaedev/identity`: `trustedProxyPeer` moved from `server/adapters/local.ts` to `@shivaedev/http/server/trustedProxy.ts`.
- `@shivaedev/contract`: Remove `prependMiddleware.ts` and `guardCommands`. A host that you compose yourself gets its guarded operations from `servedGroup` of `@shivaedev/server/servedGroup.ts`.
- `@shivaedev/server`: `servedGroup(group)` returns the group itself and no Effect, `servedGuards(websocket)` returns the Layer of its guards, and `countOperations` is gone because `servedGroup` does its work.
- `@shivaedev/client`: `mountIn` of an app takes the key of a second app as its second argument, in place of an object. A test kit that hands over `onOpen` or `onConnect` provides `PageWatch` of `@shivaedev/client/ui/PageWatch.ts` to the Layer that `mountIn` returns. The type `Watch` is gone from `ui/sessionApp.ts`, and an app whose phone stories were its only reason to take an `onConnect` drops it.

## 0.126.0 - 2027-01-01

### Changed

- Update `@shivaedev/account` from 0.6.4 to 0.6.5.
- Update `@shivaedev/admin` from 0.58.5 to 0.58.6.
- Update `@shivaedev/calendar` from 0.3.0 to 0.3.1.
- Update `@shivaedev/chat` from 0.2.5 to 0.2.6.
- Update `@shivaedev/client` from 0.10.0 to 0.11.0.
- Update `@shivaedev/contract` from 0.91.0 to 0.91.1.
- Update `@shivaedev/email` from 0.22.6 to 0.22.7.
- Update `@shivaedev/feedback` from 0.4.5 to 0.4.6.
- Update `@shivaedev/form` from 0.36.1 to 0.36.2.
- Update `@shivaedev/github` from 0.34.4 to 0.34.5.
- Update `@shivaedev/identity` from 0.89.0 to 0.89.1.
- Update `@shivaedev/jobs` from 0.69.6 to 0.69.7.
- Update `@shivaedev/kit` from 0.8.0 to 0.8.1.
- Update `@shivaedev/mcp` from 0.28.5 to 0.28.6.
- Update `@shivaedev/native` from 0.29.3 to 0.29.4.
- Update `@shivaedev/photos` from 0.4.5 to 0.4.6.
- Update `@shivaedev/push` from 0.10.0 to 0.10.1.
- Update `@shivaedev/react` from 0.109.5 to 0.109.6.
- Update `@shivaedev/server` from 0.87.2 to 0.87.3.
- Update `@shivaedev/sql` from 0.81.0 to 0.81.1.
- Update `@shivaedev/table` from 0.3.3 to 0.3.4.
- Update `@shivaedev/webhooks` from 0.19.9 to 0.19.10.

### Breaking

- `@shivaedev/client`: `AtComputer` from `ui/AtComputer.ts` takes the place of `atComputer` from `ui/atComputer.ts`. A shell that had it among its `subscriptions` writes `reads: { computer: AtComputer }`, takes `computer` from `h.reads` and drops the message and the model for it. A page or a part writes `queries: () => ({ computer: AtComputer })`.

## 0.125.0 - 2027-01-01

### Changed

- Update `@shivaedev/account` from 0.6.3 to 0.6.4.
- Update `@shivaedev/admin` from 0.58.4 to 0.58.5.
- Update `@shivaedev/calendar` from 0.2.21 to 0.3.0.
- Update `@shivaedev/chat` from 0.2.4 to 0.2.5.
- Update `@shivaedev/client` from 0.9.0 to 0.10.0.
- Update `@shivaedev/contract` from 0.90.1 to 0.91.0.
- Update `@shivaedev/email` from 0.22.5 to 0.22.6.
- Update `@shivaedev/feedback` from 0.4.4 to 0.4.5.
- Update `@shivaedev/form` from 0.36.0 to 0.36.1.
- Update `@shivaedev/identity` from 0.88.1 to 0.89.0.
- Update `@shivaedev/jobs` from 0.69.5 to 0.69.6.
- Update `@shivaedev/kit` from 0.7.2 to 0.8.0.
- Update `@shivaedev/mcp` from 0.28.4 to 0.28.5.
- Update `@shivaedev/native` from 0.29.2 to 0.29.3.
- Update `@shivaedev/photos` from 0.4.4 to 0.4.5.
- Update `@shivaedev/push` from 0.9.4 to 0.10.0.
- Update `@shivaedev/react` from 0.109.4 to 0.109.5.
- Update `@shivaedev/server` from 0.87.1 to 0.87.2.
- Update `@shivaedev/sql` from 0.80.1 to 0.81.0.
- Update `@shivaedev/webhooks` from 0.19.8 to 0.19.9.

### Breaking

- `@shivaedev/contract`: `subscribe` and `newAnswers` answer with the JSON of a query and need `Digest` from Effect. Only who builds a host by hand notices: give its server the group from `encodedAnswers`, and provide `NodeCrypto.layerDigest`.
- `@shivaedev/sql`: A model with both `owner` and `sharedWith` says that the group loses the row when the person deletes their account: `owner(Schema.String, { groupLosesIt: true })`. That is right for a membership or a vote. Where the group still needs the row, such as a loan that is out, take `owner` away, write `Schema.NullOr(Schema.String)`, and in a new migration drop `not null` and change the foreign key to `on delete set null`.
- `@shivaedev/client`: `sessionApp` draws failures, loading and notices with `kit`, so an app needs `@import "@shivaedev/kit/kit.css";` in its CSS. Delete `failure: (h, { message, ...failed }) => Failure(h, message, failed)` and `loading: (h) => Loading(h)`. A `failure` or `loading` that draws something else stays. Without them, a page that loads says "Loading…" in place of "Opening…", and Retry stands beside the `role="alert"` and no longer in it, which a story may look for.
- `@shivaedev/client`: the `notices` of `sessionApp` are gone, with `noticeView.ts`. Delete them and your copy of `noticeCard.ts`. What the class in `place` did goes into your CSS as `.kit-notices`, and what your view looked like as `.kit-notices > .kit-notice`. A notice is a `[role="dialog"]` itself, so CSS that looks for an open dialog asks for `[role="dialog"]:not(.kit-notice)`. `notices.words` is now `failureWords` of `sessionApp`.
- `@shivaedev/sql`: A table is one call, `export const Books = defineRepository(Book, { table: "books" })`, and `makeRepository` is gone. To move a repository:
  1. Write the model first and one object of options. `table` is the old `tableName`, or the old `collection` itself when the client reads the table. The `id` of the service goes; code that lists it in a type names `"table books"`.
  2. Delete `versionColumn`, `idColumn: "id"`, and `conflictColumns` that repeat the key. A number named `version` that an insert leaves out counts the edits by itself, and two rows with one key are the same by themselves.
  3. Where the old form had `idColumn: ["id", "ownerId"]`, look at the primary key in the migrations. If `id` alone is unique, delete the option. If the key has both columns, keep it, and delete `conflictColumns: ["id"]`. Never delete only one of the two.
  4. An `initialize` that only named several repositories becomes one `defineRepository` for each table, and its layers go into `services` with `Layer.mergeAll`. An operation of its own becomes an `Effect.fn` function that yields the repositories it needs. Where the table must stay hidden behind such operations, keep a service and give its layer the repository with `Layer.provide(Books.layer)`.
  5. Type check, then run one test that starts the app. It names every key that the database does not back.
- `@shivaedev/calendar`: `CalendarConnections` and `CalendarSignIns` are plain repositories without operations of their own. Connect, read and end a calendar through `Calendar`.
- `@shivaedev/identity`: `PersonalTokenRows` is a plain repository. `create`, `recognizes` and `use` are on `PersonalTokenStore` from `server/personal-tokens/service.ts`; in place of `ofOwner` and `revoke`, call `findMany` and `delete` of the repository with the `owner`.
- `@shivaedev/push`: `PushAnswers`, `PushChoices`, `PushDevices` and `PushStanding` are plain repositories. In place of their operations, call `registerDevice`, `devicesOf`, `chooseKind` and `choicesOf` from the files of these names in `server/`.

## 0.124.1 - 2027-01-01

### Changed

- Update `@shivaedev/access` from 0.11.0 to 0.11.1.
- Update `@shivaedev/account` from 0.6.2 to 0.6.3.
- Update `@shivaedev/admin` from 0.58.3 to 0.58.4.
- Update `@shivaedev/calendar` from 0.2.20 to 0.2.21.
- Update `@shivaedev/chat` from 0.2.3 to 0.2.4.
- Update `@shivaedev/client` from 0.8.1 to 0.9.0.
- Update `@shivaedev/contract` from 0.90.0 to 0.90.1.
- Update `@shivaedev/discord` from 0.12.8 to 0.12.9.
- Update `@shivaedev/email` from 0.22.4 to 0.22.5.
- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.
- Update `@shivaedev/feedback` from 0.4.3 to 0.4.4.
- Update `@shivaedev/files` from 0.1.7 to 0.1.8.
- Update `@shivaedev/form` from 0.35.1 to 0.36.0.
- Update `@shivaedev/github` from 0.34.3 to 0.34.4.
- Update `@shivaedev/http` from 0.29.0 to 0.29.1.
- Update `@shivaedev/identity` from 0.88.0 to 0.88.1.
- Update `@shivaedev/jobs` from 0.69.4 to 0.69.5.
- Update `@shivaedev/kit` from 0.7.1 to 0.7.2.
- Update `@shivaedev/mcp` from 0.28.3 to 0.28.4.
- Update `@shivaedev/native` from 0.29.1 to 0.29.2.
- Update `@shivaedev/photos` from 0.4.3 to 0.4.4.
- Update `@shivaedev/push` from 0.9.3 to 0.9.4.
- Update `@shivaedev/rate-limit` from 0.12.1 to 0.12.2.
- Update `@shivaedev/react` from 0.109.3 to 0.109.4.
- Update `@shivaedev/server` from 0.87.0 to 0.87.1.
- Update `@shivaedev/sql` from 0.80.0 to 0.80.1.
- Update `@shivaedev/webhooks` from 0.19.7 to 0.19.8.

## 0.124.0 - 2027-01-01

### Changed

- Update `@shivaedev/account` from 0.6.1 to 0.6.2.
- Update `@shivaedev/admin` from 0.58.2 to 0.58.3.
- Update `@shivaedev/calendar` from 0.2.19 to 0.2.20.
- Update `@shivaedev/chat` from 0.2.2 to 0.2.3.
- Update `@shivaedev/client` from 0.8.0 to 0.8.1.
- Update `@shivaedev/contract` from 0.89.1 to 0.90.0.
- Update `@shivaedev/email` from 0.22.3 to 0.22.4.
- Update `@shivaedev/environment` from 0.4.1 to 0.5.0.
- Update `@shivaedev/feedback` from 0.4.2 to 0.4.3.
- Update `@shivaedev/form` from 0.35.0 to 0.35.1.
- Update `@shivaedev/identity` from 0.87.1 to 0.88.0.
- Update `@shivaedev/jobs` from 0.69.3 to 0.69.4.
- Update `@shivaedev/kit` from 0.7.0 to 0.7.1.
- Update `@shivaedev/mcp` from 0.28.2 to 0.28.3.
- Update `@shivaedev/native` from 0.29.0 to 0.29.1.
- Update `@shivaedev/photos` from 0.4.2 to 0.4.3.
- Update `@shivaedev/push` from 0.9.2 to 0.9.3.
- Update `@shivaedev/react` from 0.109.2 to 0.109.3.
- Update `@shivaedev/server` from 0.86.2 to 0.87.0.
- Update `@shivaedev/sql` from 0.79.1 to 0.80.0.
- Update `@shivaedev/webhooks` from 0.19.6 to 0.19.7.

### Breaking

- `@shivaedev/identity`: `defineSeed` takes its database from `main.ts seed` and opens none itself. An app that gives its `seed` to `appCommands` changes nothing, and can delete the services that it provided to `run` by hand.
- `@shivaedev/identity`: `addresses` of `UserDirectory` gives only confirmed email addresses, so an app no longer writes to somebody whose address another person typed in. An app that lets people in before they confirm tells them on the screen that mails start after that. A service of your own that looked at `emailVerified` first can go.
- `@shivaedev/server`: `appHost` is gone, and so is an app without accounts. Start with `webHost` and return the `sessions` of `betterAuthMount` from `web`. The option `policy: "loopback"` has no successor.
- `@shivaedev/server`: An app's description always has `auth` and `jobs`. Where one is missing, add `auth: AppAuth`, what you give to `betterAuthMount`, and `jobs: { runIn: "web" }`. The next deployment creates the tables of the jobs, and from then on the app removes expired sessions, old guests and deleted rows by itself.
- `@shivaedev/server`: `@effect/platform-node`, `@effect/sql-pg`, `@shivaedev/jobs` and `better-auth` are required peers. An app made with `create-app` has them.
- `@shivaedev/contract`: A query with a `readPolicy` asks it also when another operation or a tool runs it with `.run(…)`, so its `run` can fail with `QueryReadDenied` and with what the policy fails with. Where the types don't allow that, answer it, with `Effect.catchTag("QueryReadDenied", () => …)`. A job has no person, so move what it shares with such a query into a function that both call. For a tool of `mcp`, answer it with what a stranger should hear, such as `Effect.catchTag("QueryReadDenied", () => new NotFound({ message: "That list does not exist" }))`, or they read that something went wrong.
- `@shivaedev/sql`: An entry of `where` that may be `undefined` does not compile, and an `undefined` that gets there is refused, because it used to find every row. For a filter that somebody may leave empty, leave the entry out: `where: { ...(tag === undefined ? {} : { tag }), userId }`.

## 0.123.0 - 2027-01-01

### Changed

- Update `@shivaedev/account` from 0.6.0 to 0.6.1.
- Update `@shivaedev/admin` from 0.58.1 to 0.58.2.
- Update `@shivaedev/calendar` from 0.2.18 to 0.2.19.
- Update `@shivaedev/chat` from 0.2.1 to 0.2.2.
- Update `@shivaedev/client` from 0.7.0 to 0.8.0.
- Update `@shivaedev/contract` from 0.89.0 to 0.89.1.
- Update `@shivaedev/discord` from 0.12.7 to 0.12.8.
- Update `@shivaedev/email` from 0.22.2 to 0.22.3.
- Update `@shivaedev/feedback` from 0.4.1 to 0.4.2.
- Update `@shivaedev/files` from 0.1.6 to 0.1.7.
- Update `@shivaedev/form` from 0.34.1 to 0.35.0.
- Update `@shivaedev/github` from 0.34.2 to 0.34.3.
- Update `@shivaedev/http` from 0.28.0 to 0.29.0.
- Update `@shivaedev/identity` from 0.87.0 to 0.87.1.
- Update `@shivaedev/kit` from 0.6.0 to 0.7.0.
- Update `@shivaedev/mcp` from 0.28.1 to 0.28.2.
- Update `@shivaedev/native` from 0.28.0 to 0.29.0.
- Update `@shivaedev/photos` from 0.4.1 to 0.4.2.
- Update `@shivaedev/push` from 0.9.1 to 0.9.2.
- Update `@shivaedev/rate-limit` from 0.12.0 to 0.12.1.
- Update `@shivaedev/react` from 0.109.1 to 0.109.2.
- Update `@shivaedev/server` from 0.86.1 to 0.86.2.
- Update `@shivaedev/table` from 0.3.2 to 0.3.3.
- Update `@shivaedev/webhooks` from 0.19.5 to 0.19.6.

### Breaking

- `@shivaedev/form`: On Effect UI, a form is drawn as a part is: `EditNote(h, { props: note, onEmit: { Saved: ({ value }) => … } })` is `EditNote(h, { ...note, onDone: (value) => … })`, and `NewNote(h, {})` is `NewNote(h)`. Put what stood in `slots: { end }` behind the form.
- `@shivaedev/form`: A form of `formFor` takes the person with the rest: `EntryForm(person)(h, { props })` is `EntryForm(h, { ...entry, person })`.
- `@shivaedev/form`: `save("Add", "Adding…")` is `save("Add")`. The button turns a wheel in place of its words, as every other one.
- `@shivaedev/form`: A control of your own gets one flat argument: `field.draw("Colour", (own) => own.given((h, { change }) => …))` is `field.draw("Colour", ({ h, set, value }) => …)`. `set(value)` puts a value there and `set(null)` empties the field. `change` is `set`, and `texts`, `attributes` and `place` stand beside it. `pick` is `looks` on the choice. `input` is an `InputBox(h)` from `kit` that shows `texts`, as [the guide](https://github.com/ShivaeDev/platform/tree/main/packages/form#lay-it-out) shows: one that shows `value` empties itself while the text is not valid yet.
- `@shivaedev/form`: `hint("…")` is `hint` of a field, or a line of your own. `button("50 g", { sets })` is `Button(h, "50 g").on("click", set(…))`. What `saved` told is `says` or `onDone`.
- `@shivaedev/form`: A form with `autosave` does not compile without the record it changes, and `form(api.diary.of(person).write, …)` does not compile: write `formFor`.

## 0.122.0 - 2027-01-01

### Changed

- Update `@shivaedev/account` from 0.5.0 to 0.6.0.
- Update `@shivaedev/admin` from 0.58.0 to 0.58.1.
- Update `@shivaedev/calendar` from 0.2.17 to 0.2.18.
- Update `@shivaedev/changes` from 0.20.1 to 0.21.0.
- Update `@shivaedev/chat` from 0.2.0 to 0.2.1.
- Update `@shivaedev/client` from 0.6.0 to 0.7.0.
- Update `@shivaedev/contract` from 0.88.0 to 0.89.0.
- Update `@shivaedev/email` from 0.22.1 to 0.22.2.
- Update `@shivaedev/feedback` from 0.4.0 to 0.4.1.
- Update `@shivaedev/form` from 0.34.0 to 0.34.1.
- Update `@shivaedev/identity` from 0.86.0 to 0.87.0.
- Update `@shivaedev/jobs` from 0.69.2 to 0.69.3.
- Update `@shivaedev/kit` from 0.5.0 to 0.6.0.
- Update `@shivaedev/mcp` from 0.28.0 to 0.28.1.
- Update `@shivaedev/native` from 0.27.0 to 0.28.0.
- Update `@shivaedev/photos` from 0.4.0 to 0.4.1.
- Update `@shivaedev/push` from 0.9.0 to 0.9.1.
- Update `@shivaedev/react` from 0.109.0 to 0.109.1.
- Update `@shivaedev/server` from 0.86.0 to 0.86.1.
- Update `@shivaedev/sql` from 0.79.0 to 0.79.1.
- Update `@shivaedev/webhooks` from 0.19.4 to 0.19.5.

### Breaking

- `@shivaedev/identity`: An app that registers `accountPreferences()` takes each person's time zone and language from their device. Delete `accountPreferences: true` from `betterAuthMount`.
- `@shivaedev/client`: `makeAuth` sends the time zone and the language by itself and takes no `plugins`. Delete `plugins: [preferencesPlugin()]`.
- `@shivaedev/identity`: Ask `AccountClock` with the names that `accountDays` has. Replace `logicalDay(id)` with `today(id)`, `logicalDay(id, moment)` with `dayOfMoment(id, moment)`, and `dayRange(id, day)` with `boundsOfDay(id, day)`.
- `@shivaedev/identity`: A day is a `Day` from `@shivaedev/identity/day.ts`, not any text. Use it as the schema in payloads and rows, and `Day.make("2026-12-31")` for a day written in the code.
- `@shivaedev/identity`: Write the start of a day as a time: `accountPreferences({ dayStart: "04:00" })` instead of `240`. `AccountPreferences.get` returns it, so call `accountDays(preferences)` without the second argument. Where you build those zones yourself, or send them for another person, add `dayStart` beside `timezone` and `pastZones`, with the schema `TimeOfDay` from `@shivaedev/identity/accountDays.ts`.
- `@shivaedev/identity`: `accountDays` no longer returns `zoneOfDay`. Count from `boundsOfDay(day).start` instead.
- `@shivaedev/identity`: `AccountClock`, and `get` and `set` of `AccountPreferencesStore`, fail with `SqlError` or `SchemaError` instead of `AuthUnavailable`. An operation needs no handler for them, so remove the one for `AuthUnavailable`. Where a function of yours names its errors, name these two.

## 0.121.0 - 2027-01-01

### Added

- The guides that say which package does which job, and how to build a feature, come with the package. They are in `node_modules/@shivaedev/platform/docs` and fit the installed versions. They stood in `docs/framework` of the repository before, so change your links to `packages/platform/docs`.
- The guide `docs/security.md` says what an app is protected against without your doing, and what you look at yourself. The page of packages also lists the jobs that have no package yet, with what to do until then.
- The guide `docs/share-with-a-group.md` builds what a flat, a family or a club shares: members, an invitation, the page that joins, leaving and removing.

### Changed

- The guide to pages shows how to split a view into functions and how to name the type of a row.
- The guide on sharing with a group refuses somebody who is no member with `Forbidden`, which also takes the list off a page that is open.

### Breaking

- `@shivaedev/access`: The permissions of the admin area start with `admin.`, such as `admin.users.read`, and `permission("admin.…")` does not compile. Where you wrote such a name as text, such as `users.read`, add `admin.` before it. Nothing changes where you import `ReadUsers`.
- `@shivaedev/admin`: On Effect UI, take `withAdmin`, `adminContracts` and `adminRoutes` out of `src/client`. `pnpm generate` brings them. `roleNames` is gone: a role is shown by its name as words, so `super_admin` is "Super admin".
- `@shivaedev/identity`: The module of the sessions is called `admin.sessions`.
- `@shivaedev/native`: The password of the Android upload key lies in a file beside its keystore instead of in the Mac's Keychain. The file has the keystore's name and ends in `.password`: `~/keys/notes-upload.password` belongs to `~/keys/notes-upload.jks`. Write it once with `(umask 077; security find-generic-password -s <app id>-android-upload -a <alias> -w > ~/keys/notes-upload.password)` and run `sync`.
- `@shivaedev/client`: `queryView({ name: "Count", queries, view })` is `part("Count", { queries, view })`. Name its props in `props: { bookId: Schema.Int }`, and draw it with `Count(h, { bookId })` in place of `Count(h, { props: { bookId } })`, or with `Count(h)`. With other props it shows nothing of the last answer until the next one is there. What somebody types into a search goes into `state`, where the last answer stays.
- `@shivaedev/client`: `contractView("Greetings", Hello, (h, api) => …)` is `part("Greetings", { contract: Hello, view: (h, { api }) => … })`.
- `@shivaedev/client`: `failures` of a query or a command is `rejections`, each with the words alone: ``{ NoteLocked: ({ owner }) => `Ask ${owner}.` }``. A rejection of your own needs no entry any more, because its own message is shown.
- `@shivaedev/client`: `live(query)` is gone. Name the query in `queries`, inside `asResult` where the view says itself what it shows until the answer is there.
- `@shivaedev/client`: `sends(command)` is gone. Give a control `runs: send(command, input)`, and in the `update` of a component write `$.run(send(command, input).pipe(Command.match({ onFailure, onSuccess })))`.
- `@shivaedev/client`: The action of a notice is `{ label: "Undo", runs: send(command, input) }` in place of `run: command.run(input)`.
- `@shivaedev/client`: A module that acts for somebody else has no operations of its own on Effect UI. Write `api.diary.mine` or `api.diary.of(person)`.
- `@shivaedev/account`: Its parts for Effect UI take no `props` around what you hand them, and no empty `{}`: `AccountSection(h)` and `DataSection(h, { warning })`.
- `@shivaedev/native`: In an app that has Google on the web, the buttons for Google also show in the installed app, and they do nothing in store builds from before this release. With the `updates` part, release a new build and raise `minimumBuild` to it in the same commit, before you deploy.
- `@shivaedev/identity`: A `SessionCredential` of your own needs `openProvider`, which opens a provider's page in the phone's browser. `startNative` brings it. In a phone shell that you built yourself, write it as [Other origins](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/other-origins.md#a-phone-shell-that-you-built-yourself) shows, or let it fail if you offer no provider.
- `@shivaedev/photos`: `jpegSize` moved. Import it from `@shivaedev/photos/jpegSize.ts` in place of `@shivaedev/photos/server/jpegSize.ts`.
- `@shivaedev/admin`: On Effect UI, `besideError` is gone. Write a page at `/admin/errors` that draws `ErrorList(h, { beside: AboutError })`.
- `@shivaedev/native`: An app on Effect UI no longer passes `parts: [phonesPart(api.phones, client)]` to `sessionApp`. Remove it, because handing `push` to `startNative` is enough, and connect the client with `phones: Phones` from `@shivaedev/push/generated/Phones.ts`.
- `@shivaedev/sql`: Every read, change and delete of a table with an `owner` says whose rows it means, or does not compile. This changes only an app's server; its screens stay as they are, on React and on Effect UI.
  - A list: add the owner to `where`, as in `findMany({ where: { userId } })`. The same goes for `findOne`, `count`, `aggregate`, `latestPerGroup`, `recentlyDeleted`, `restore` and a `delete` with a filter.
  - One row: `findById({ id, userId })`, `update({ id, title, userId }, …)` and `delete({ id, userId })`, also when `idColumn` is only `id`. `idColumn: ["id", "userId"]` can become the plain `id` again. A collection's `item(id)` then takes the plain id as well.
  - Everybody's rows, in a job, an admin page or a public page: `where: { userId: anyone }`, from `@shivaedev/sql/anyone.ts`. A job that got only an id reads the row with `findOne({ where: { id, userId: anyone } })` and then knows its owner. Never take an id from the browser this way, unless the next line checks who may see the row.
  - Rows of a list, a family or a team have no owner. Mark that column with `sharedWith` from `@shivaedev/sql/sharedWith.ts`; reads, changes and deletes then name it in the same way. Beside an `owner`, mark it only when everybody in the group may see every one of those rows: a surprise is not shared with the family.
- `@shivaedev/sql`: `upsert` and `upsertMany` leave a row alone that is somebody else's and stop with a defect. To take it over on purpose, such as a phone that another person signs in on, add `updateWhere: { userId: anyone }`.
- `@shivaedev/sql`: `delete` and `restore` refuse an entry that is `undefined`, because a lost id would take everything that the rest of the filter matches.
- `@shivaedev/sql`: `insertOrFind` is there only when `conflictColumns` are part of `idColumn`.
- `@shivaedev/sql`: `allRows` is gone. Name the rows, or write `` sql`delete from …` ``.

## 0.120.0 - 2026-12-31

### Changed

- The README and the npm pages of `platform` and `create-app` say who Platform is for and what to tell your agent.

### Breaking

- `@shivaedev/chart`: `LineChart`, `AreaChart` and `BarChart` are one `Chart(h, rows, options, (draw) => marks)` from `@shivaedev/chart/Chart.ts`. Instead of `LineChart(h, runs, { label, series: [...], x })` write `Chart(h, runs, { label, x }, ({ line }) => [line.duration("Duration")])`, with `area` or `bar` for the other two. A value that no field holds is `line("Name", (run) => ...)`.
- `@shivaedev/chart`: `fit: true` is `zero: false`. `curve: "step"` is `{ step: true }` on the line. `points: "only"` is `dots`, and the dots of a line now follow from how many rows there are. A series with `low` is `band("Usual", (week) => [week.low, week.high])`.
- `@shivaedev/chart`: `stacked` and `start` are gone. Give each bar that stands on another both ends, such as `bar("Fat", (day) => [day.protein, day.protein + day.fat])`. An area on another is a `band`.
- `@shivaedev/chart`: `steps` is gone. A value that is a `Duration` gets the steps of a clock, and reads as `3m 12s` without `words`.
- `@shivaedev/chart`: `tip` is `details`, which stands below the values instead of in their place and is read aloud too.
- `@shivaedev/chart`: `picked` asks each row, such as `picked: (run) => run.id === picked`, instead of taking one.
- `@shivaedev/chart`: `key` is the label unless you give one, and a number in it that counts ten rows or more may change. Two charts with the same label on one page need a `key` each.
- `@shivaedev/native`: `nativeRoutes(nativeApp)` from `server/nativeRoutes.ts` takes the place of `nativeAssociation(nativeApp)` and `nativeUpdates(nativeApp)`. Put it once among the routes of your host and remove the other two.
- `@shivaedev/kit`: Every control is `Control(h, words, options, contents)`. The words moved out of the options and the children: `Button(h).children("Save")` is `Button(h, "Save")`, `IconButton(h, { label: "Delete" }).children(TrashIcon(h))` is `IconButton(h, "Delete", { icon: TrashIcon })`, `Card(h, { title: "Price" })` is `Card(h, "Price")`, and `Badge`, `ButtonLink`, `EmptyState`, `Failure`, `Loading` and `Notice` take theirs in the same place.
- `@shivaedev/kit`: `Input`, `Textarea` and `Select` bring their own label, hint and error, so `Field(h, { control: Input(h), error, label: "Title", name: "title" })` is `Input(h, "Title", { error })`. `Field` and `Group` are left for a control of your own. `DrawnField` and `fieldAttributes` are gone.
- `@shivaedev/kit`: `Choices` and `Select` take their values as pairs, such as `Choices(h, "Show", [["day", "Day"], ["week", "Week"]], { onPick, value })`. For a group in which a person takes several, put `Choice`s into a `Group`.
- `@shivaedev/kit`: `Confirm` is the option `asks` of the control that starts it, and `runs` and `onDone` take the place of the messages and the state around it: `Button(h, "Delete", { asks: { description, title }, onDone, runs })`. A button that runs is busy by itself.
- `@shivaedev/kit`: `Dialog(h, title, { button }, (close) => contents)` opens from its button and keeps by itself whether it is open. Without `button` it takes `onClose`, and the page draws it only while it is open. `open`, `busy` and `children` are gone. `Sheet` is the same `Dialog`, with `from: "left"` for a menu of pages.
- `@shivaedev/kit`: `Menu(h, { button }, items)` holds `Button`, `ButtonLink`, `Checkbox`, `Dialog` and `h.hr` instead of `sections` with items of their own.
- `@shivaedev/kit`: `Settings`, `SettingsGroup`, `SettingsRow` and `SettingsNote` are `List`, `ListRow` and `ListLink`. `Tabs` is `Choices`, with what it shows below it. `Tooltip` is the name of an `IconButton` or the words of `disabled`; more to read is a `Popover`. `Actions` is `Row`. `Skeleton` is `Loading`.
- `@shivaedev/client`: `Send` from `ui/Send.ts` is `SendCommand` from `ui/SendCommand.ts`. Only code that reads commands by their tag names it.
- `@shivaedev/client`: `SignOut` fails with `StillSignedIn`, which has a `message`, instead of the bare error of the session.
- `@shivaedev/account`: `SignOutButton` is gone. Write `Button(h, "Sign out", { runs: SignOut.make() })`, with `SignOut` from `@shivaedev/client/ui/SignOut.ts`.
- `@shivaedev/client`: On Effect UI, `page(path, { who, queries, title, view })` from `@shivaedev/client/ui/page.ts` defines a page. `signedIn`, `allowed`, `invited`, `signedOut`, `anybody`, `marketing`, `visitorsSee` and `framed` are gone from `ui/pages.ts`. Instead of `Note: signedIn(NotePage, ({ params }) => params)` with a `queryView`, write `NotePage: page("/notes/:id", { queries: ({ params }) => …, title, view, who: "signedIn" })`. A permission is `who: ReadNotes`, `marketing` is `prerendered: true`, `framed` is `frame`, and in place of `visitorsSee` two pages have the same address, one of them for visitors.
- `@shivaedev/client`: `queryView` gives `view` one object, so `(h, { note }, { refresh, props })` is `(h, { id, note, refresh })`.
- `@shivaedev/admin`: On Effect UI, admin pages are pages with an address below `/admin/`, and `adminArea` and `adminPages` are gone. Spread `adminRoutes` into `Route.union` and `adminContracts` into `connect`, and hand all pages of the app to `withAdmin(api, pages)`.

## 0.119.0 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.6 to 0.10.7.
- Update `@shivaedev/account` from 0.2.0 to 0.3.0.
- Update `@shivaedev/admin` from 0.56.1 to 0.56.2.
- Update `@shivaedev/calendar` from 0.2.15 to 0.2.16.
- Update `@shivaedev/client` from 0.3.0 to 0.4.0.
- Update `@shivaedev/contract` from 0.86.0 to 0.86.1.
- Update `@shivaedev/discord` from 0.12.5 to 0.12.6.
- Update `@shivaedev/email` from 0.20.3 to 0.21.0.
- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.
- Update `@shivaedev/feedback` from 0.3.22 to 0.3.23.
- Update `@shivaedev/files` from 0.1.4 to 0.1.5.
- Update `@shivaedev/form` from 0.33.0 to 0.33.1.
- Update `@shivaedev/github` from 0.34.0 to 0.34.1.
- Update `@shivaedev/http` from 0.27.0 to 0.27.1.
- Update `@shivaedev/identity` from 0.84.1 to 0.85.0.
- Update `@shivaedev/jobs` from 0.69.0 to 0.69.1.
- Update `@shivaedev/kit` from 0.2.0 to 0.3.0.
- Update `@shivaedev/mcp` from 0.27.2 to 0.27.3.
- Update `@shivaedev/native` from 0.25.1 to 0.25.2.
- Update `@shivaedev/photos` from 0.3.15 to 0.3.16.
- Update `@shivaedev/push` from 0.8.12 to 0.8.13.
- Update `@shivaedev/rate-limit` from 0.11.6 to 0.12.0.
- Update `@shivaedev/react` from 0.108.0 to 0.108.1.
- Update `@shivaedev/server` from 0.84.1 to 0.84.2.
- Update `@shivaedev/sql` from 0.78.2 to 0.78.3.
- Update `@shivaedev/webhooks` from 0.19.2 to 0.19.3.

### Breaking

- `@shivaedev/account`: `AccountSection` and `DataSection` find `auth` and the contract in the running app. Delete `accountSections({ … })`, import both from files of their own and write `DataSection(h, { props: { warning } })` with the words that were `goes`.
- `@shivaedev/account`: `signInWays` and `confirmEmail` are gone. Spread `accountRoutes` into `Route.union` and `accountPages(AppRoute)` into the pages instead of your own pages to sign in and sign up.
- `@shivaedev/client`: Import the types `Auth` and `AuthActions` from `@shivaedev/client/Auth.ts` instead of `@shivaedev/client/adapters/makeAuth.ts`.
- `@shivaedev/email`: `authEmailQueue` no longer takes `paths`. Give your pages the addresses `/reset-password`, `/sign-in` and `/confirm-email`.
- `@shivaedev/identity`: `password` in the offers to sign in says only that the server has passwords. Read `resetsPassword` to know whether it can mail a link.

## 0.118.0 - 2026-12-31

### Changed

- Update `@shivaedev/account` from 0.1.0 to 0.2.0.
- Update `@shivaedev/admin` from 0.56.0 to 0.56.1.
- Update `@shivaedev/client` from 0.2.0 to 0.3.0.
- Update `@shivaedev/email` from 0.20.2 to 0.20.3.
- Update `@shivaedev/feedback` from 0.3.21 to 0.3.22.
- Update `@shivaedev/form` from 0.32.0 to 0.33.0.
- Update `@shivaedev/identity` from 0.84.0 to 0.84.1.
- Update `@shivaedev/mcp` from 0.27.1 to 0.27.2.
- Update `@shivaedev/native` from 0.25.0 to 0.25.1.
- Update `@shivaedev/photos` from 0.3.14 to 0.3.15.
- Update `@shivaedev/push` from 0.8.11 to 0.8.12.
- Update `@shivaedev/react` from 0.107.0 to 0.108.0.
- Update `@shivaedev/server` from 0.84.0 to 0.84.1.
- Update `@shivaedev/table` from 0.2.0 to 0.3.0.

### Breaking

- `@shivaedev/table`: The columns function gets one argument: write `column("Per test", …)` for `own("Per test", …)`, and `column.name(…)` for `columns.name(…)`.
- `@shivaedev/table`: On a column, `{ sorted: "down" }` is now `{ sorts: "down" }` and `{ headed: false }` is `{ heading: "hidden" }`. Delete `wraps`, since long texts wrap by themselves, and `sorts: false`: a table whose order says something takes `sorts: false` as a whole.
- `@shivaedev/table`: For `chosen` and `onChoose` write `ticked: (chosen) => …`, which gets the ticked rows and returns what a person can do with them. The table keeps the ticks, so delete your page's field and message for them. The rows need an `id`.
- `@shivaedev/table`: Delete `onPhone` and `phone: false`. Where the columns don't fit, the table shows each row as a short list by itself. Write a second line as `(name, run) => [name, h.small(run.branch)]`.
- `@shivaedev/table`: Delete `id`. Rows without an `id` of their own go by what they show.
- `@shivaedev/table`: For `highlighted` put `aria-current` on something in the row, such as its link.
- `@shivaedev/react`: `COMPUTER` moved from `client/useComputer.ts` to `@shivaedev/client/computer.ts`. `useComputer` stays where it is.

## 0.117.0 - 2026-12-31

### Changed

- Update `@shivaedev/account` from 0.0.0 to 0.1.0.
- Update `@shivaedev/admin` from 0.55.1 to 0.56.0.
- Update `@shivaedev/chart` from 0.1.0 to 0.2.0.
- Update `@shivaedev/client` from 0.1.0 to 0.2.0.
- Update `@shivaedev/contract` from 0.85.0 to 0.86.0.
- Update `@shivaedev/email` from 0.20.1 to 0.20.2.
- Update `@shivaedev/feedback` from 0.3.20 to 0.3.21.
- Update `@shivaedev/form` from 0.31.3 to 0.32.0.
- Update `@shivaedev/icon` from 0.1.0 to 0.2.0.
- Update `@shivaedev/identity` from 0.83.0 to 0.84.0.
- Update `@shivaedev/jobs` from 0.68.1 to 0.69.0.
- Update `@shivaedev/kit` from 0.1.0 to 0.2.0.
- Update `@shivaedev/mcp` from 0.27.0 to 0.27.1.
- Update `@shivaedev/native` from 0.24.9 to 0.25.0.
- Update `@shivaedev/photos` from 0.3.13 to 0.3.14.
- Update `@shivaedev/push` from 0.8.10 to 0.8.11.
- Update `@shivaedev/react` from 0.106.0 to 0.107.0.
- Update `@shivaedev/server` from 0.83.0 to 0.84.0.
- Update `@shivaedev/table` from 0.1.0 to 0.2.0.
- Update `@shivaedev/webhooks` from 0.19.1 to 0.19.2.

### Breaking

- `@shivaedev/form`: What keeps a person's typed text on the device moved to `@shivaedev/client`, so that both view libraries share it. Import `DraftStorage`, `DraftStorageProvider`, `DraftFiles` and `StoredFile` from `@shivaedev/client/DraftStorage`, and `draftSession` and `browserDraftStorage` from `@shivaedev/client/adapters/…`.
- `@shivaedev/react`: `useBrowserErrors` moved from `react/client/adapters/useBrowserErrors.ts` to `react/client/useBrowserErrors.ts`, and `reportBrowserError` to `client/adapters/browserErrors.ts`. Change the imports.
- `@shivaedev/react`: The types of the `failures` option moved from `client/failures.ts` to `@shivaedev/client/failureChoices.ts`, where Effect UI reads them too.
- `@shivaedev/contract`: An app has one connection, so what belongs to it sits on the client that `makeClient` returns, not on each contract's operations. `LiveConnection`, `composeBindings` and `liveBindings` are gone. To keep the connection open, mount the client's `runtime`. To open a new one for a session that changed, call `renewConnection(client, registry)`. To say whose connection it is, set `socketIdentity`, which moved to `@shivaedev/contract/socketIdentity`. For the state of the connection, read `clientActivity(client).connectionStatus`.
- `@shivaedev/server`: `appHost` no longer takes `config.disablePreemptiveShutdown`, which no app used. Its option types are `HostOptions`, in place of `AppHttpHostOptions` and `HostCoreOptions`.
- `@shivaedev/server`: `appDatabase` on its own fails with Effect's `ConfigError` when `DATABASE_URL` is wrong. Inside a host the start still stops with `WrongSetting`.
- `@shivaedev/server`: The type `ModuleLayer` is in `@shivaedev/server/ModuleLayer.ts`, no longer in `AppModule.ts`.
- `@shivaedev/jobs`: `QueueWorker` and `ScheduledWorker` are one type, `JobRegistration`: a `queue`, and `run`, which does one stored job. Write `JobRegistration` where you named either.
- `@shivaedev/jobs`: The job that a handler gets has no `signal`. The handler is interrupted when its time is up or its job was given to another worker, so use the signal that `Effect.tryPromise` passes to your call.
- `@shivaedev/jobs`: The client of `PgBoss` and `JobsClientFactory` has pg-boss's own types. Import them from `pg-boss`: `PgBoss` for `PgBossClient` and `EngineClient`, `ConstructorOptions` for `ClientOptions`, `FindJobsOptions` for `JobReadOptions`, `SendOptions` for `ClientSendOptions`, `Db` for `ClientDatabase`, `Schedule` for `EngineSchedule` and `JobWithMetadata` for `WorkerJob`. `Job` and `JobState` stay in `@shivaedev/jobs/server/job.ts`.
- `@shivaedev/contract`: Two pieces for a host that serves operations by hand got simpler. `subscribe` returns the stream of updates, so drop the `Stream.unwrap` around it. `authorizeReads` reads the viewer from `CurrentViewer`, so drop its third argument and provide `CurrentViewer` where you passed another one. The schema `QueryUpdate`, `policyContext` and `RunFailure` are gone; the type `QueryUpdate` stays, and `Failure` is what `RunFailure` was.

## 0.116.0 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.55.0 to 0.55.1.
- Update `@shivaedev/calendar` from 0.2.14 to 0.2.15.
- Update `@shivaedev/chart` from 0.0.0 to 0.1.0.
- Update `@shivaedev/chat` from 0.0.0 to 0.1.0.
- Update `@shivaedev/client` from 0.0.0 to 0.1.0.
- Update `@shivaedev/contract` from 0.84.3 to 0.85.0.
- Update `@shivaedev/email` from 0.20.0 to 0.20.1.
- Update `@shivaedev/feedback` from 0.3.19 to 0.3.20.
- Update `@shivaedev/github` from 0.33.6 to 0.34.0.
- Update `@shivaedev/icon` from 0.0.0 to 0.1.0.
- Update `@shivaedev/identity` from 0.82.0 to 0.83.0.
- Update `@shivaedev/jobs` from 0.68.0 to 0.68.1.
- Update `@shivaedev/kit` from 0.0.0 to 0.1.0.
- Update `@shivaedev/mcp` from 0.26.6 to 0.27.0.
- Update `@shivaedev/native` from 0.24.8 to 0.24.9.
- Update `@shivaedev/photos` from 0.3.12 to 0.3.13.
- Update `@shivaedev/push` from 0.8.9 to 0.8.10.
- Update `@shivaedev/react` from 0.105.6 to 0.106.0.
- Update `@shivaedev/server` from 0.82.0 to 0.83.0.
- Update `@shivaedev/sql` from 0.78.1 to 0.78.2.
- Update `@shivaedev/table` from 0.0.0 to 0.1.0.
- Update `@shivaedev/webhooks` from 0.19.0 to 0.19.1.

### Breaking

- `@shivaedev/react`: What needs no React moved to `@shivaedev/client`. Add the package and change the imports: `react/client/<file>.ts` becomes `client/<file>.ts` for `AccountCommands`, `adapters/browserTracing`, `adapters/makeAuth`, `authAction`, `authSession`, `boundOperation`, `deviceStorage`, `hostOrigin`, `pageHidden`, `showTheme` and `unexpectedFailure`, and `react/<file>.ts` becomes `client/<file>.ts` for `AtomServices`, `can`, `returnPath` and `signInSearch`. The `client` that `makeAuth` returns has no `useSession` any more; read `session.atom`.
- `@shivaedev/identity`: `LinkedAccounts` replaces `SessionUserWithProviderAccounts`, and every operation of a signed-in person has it, so `AuthenticatedUserWithProviderAccounts` is gone. `const user = yield* SessionUserWithProviderAccounts; const accounts = yield* user.providerAccounts;` becomes `const accounts = yield* (yield* LinkedAccounts).list;`, a `name` or `email` comes from `SessionUser`, and a module that declared the other middleware drops it.
- `@shivaedev/identity`: A session provider of your own returns `linkedAccounts` beside `user`, no longer `providerAccounts` on it, and its type is `SessionProvider` without a parameter. `authenticatedUserLayer` and `maybeAuthenticatedLayer` have their own files in `@shivaedev/identity/server/`. `recheckEachUpdate` takes the operation and an Effect that answers with what the caller may know now.
- `@shivaedev/mcp`: Tools read a person's accounts from `LinkedAccounts` in place of `SessionUserWithProviderAccounts`.
- `@shivaedev/contract`: `commandResult` is gone, because `invalidateOnCommit` announces the same keys and also works in a job or a helper, where `commandResult` failed. `return yield* commandResult({ invalidates: keys, result })` becomes `yield* invalidateOnCommit(keys); return result;`, with `invalidateOnCommit` from `@shivaedev/sql/transact.ts`.
- `@shivaedev/github`: A list has no `onDecodeError` and no `skipped`. An item that does not match your schema fails the call, as it did without the option. Make a field optional in the schema when GitHub may leave it out.
- `@shivaedev/server`: `rpcPath` of a host and `changes` of its database settings are gone. Calls go to `/rpc`, where every client sends them, and the channel for live updates comes from the name of the database. Delete both.
- `@shivaedev/contract`: `isLiveConnection` is gone. Only `screenPending` used it.
- `@shivaedev/identity`: `UndeclaredDefaultRole` and `DelegationRuleMissing` are gone, because the compiler refuses both mistakes: `defineAuth` takes only a role that `roles` has, and `appCommands` names a delegation rule that no registration provides. If your code catches one of them, delete that.

## 0.115.0 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.8 to 0.55.0.
- Update `@shivaedev/calendar` from 0.2.13 to 0.2.14.
- Update `@shivaedev/discord` from 0.12.4 to 0.12.5.
- Update `@shivaedev/email` from 0.19.14 to 0.20.0.
- Update `@shivaedev/feedback` from 0.3.18 to 0.3.19.
- Update `@shivaedev/files` from 0.1.3 to 0.1.4.
- Update `@shivaedev/github` from 0.33.5 to 0.33.6.
- Update `@shivaedev/http` from 0.26.3 to 0.27.0.
- Update `@shivaedev/identity` from 0.81.0 to 0.82.0.
- Update `@shivaedev/jobs` from 0.67.2 to 0.68.0.
- Update `@shivaedev/mcp` from 0.26.5 to 0.26.6.
- Update `@shivaedev/native` from 0.24.7 to 0.24.8.
- Update `@shivaedev/photos` from 0.3.11 to 0.3.12.
- Update `@shivaedev/push` from 0.8.8 to 0.8.9.
- Update `@shivaedev/react` from 0.105.5 to 0.105.6.
- Update `@shivaedev/server` from 0.81.4 to 0.82.0.
- Update `@shivaedev/sql` from 0.78.0 to 0.78.1.
- Update `@shivaedev/webhooks` from 0.18.8 to 0.19.0.

### Breaking

- `@shivaedev/jobs`: A queue stores its own jobs, and an app that enqueues into a queue nobody works no longer compiles. Delete every `makePgBoss` service. `jobs.enqueue(SendWelcome, payload)` becomes `SendWelcome.enqueue(payload)`, `jobs.retry(SendWelcome, id)` becomes `SendWelcome.retry(id)` and `jobs.runScheduleNow(RemoveDrafts)` becomes `RemoveDrafts.runNow`. A service that lists `requires: [Jobs]` lists the queue instead: `requires: [SendWelcome]`. Where a story starts the jobs by itself, `Jobs.layer({ jobs })` becomes `workerLayer(jobs).pipe(Layer.provideMerge(queueLayer(jobs)))`. A helper that takes any queue types it as `JobQueue` instead of `QueueDefinition`.
- `@shivaedev/server`: A registration has one list, `jobs: [sendWelcome, removeDrafts]`, in place of `jobModule` and its `producer`, `queues` and `workers`. The names of removed queues go under `retiredJobs`. `queues` and `workers` are gone. A Layer that only the worker starts goes into the `jobs.services` of the app's description.
- `@shivaedev/webhooks`: `webhookJob` and the route's `jobs` option are gone. An event returns what the queue's `enqueue` gives: `[IndexIssue.enqueue({ number })]`.
- `@shivaedev/email`: `defineEmailQueue` takes the queue's `name` as before and returns the queue itself as `queue`, in place of the `Jobs` service. Its `registration` stays all the wiring.
- `@shivaedev/admin`: The Jobs page shows the jobs of every registration, so nothing lists queues for it.

## 0.114.0 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.5 to 0.10.6.
- Update `@shivaedev/admin` from 0.54.7 to 0.54.8.
- Update `@shivaedev/calendar` from 0.2.12 to 0.2.13.
- Update `@shivaedev/contract` from 0.84.2 to 0.84.3.
- Update `@shivaedev/discord` from 0.12.3 to 0.12.4.
- Update `@shivaedev/email` from 0.19.13 to 0.19.14.
- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.
- Update `@shivaedev/feedback` from 0.3.17 to 0.3.18.
- Update `@shivaedev/files` from 0.1.2 to 0.1.3.
- Update `@shivaedev/form` from 0.31.2 to 0.31.3.
- Update `@shivaedev/github` from 0.33.4 to 0.33.5.
- Update `@shivaedev/http` from 0.26.2 to 0.26.3.
- Update `@shivaedev/identity` from 0.80.1 to 0.81.0.
- Update `@shivaedev/jobs` from 0.67.1 to 0.67.2.
- Update `@shivaedev/mcp` from 0.26.4 to 0.26.5.
- Update `@shivaedev/native` from 0.24.6 to 0.24.7.
- Update `@shivaedev/photos` from 0.3.10 to 0.3.11.
- Update `@shivaedev/push` from 0.8.7 to 0.8.8.
- Update `@shivaedev/rate-limit` from 0.11.5 to 0.11.6.
- Update `@shivaedev/react` from 0.105.4 to 0.105.5.
- Update `@shivaedev/server` from 0.81.3 to 0.81.4.
- Update `@shivaedev/sql` from 0.77.2 to 0.78.0.
- Update `@shivaedev/webhooks` from 0.18.7 to 0.18.8.

### Breaking

- `@shivaedev/identity`: `loopbackOnly` is gone from `server/adapters/local.ts`, because no application used it. For a page that only this machine may open, check `localTransport()` with the request.
- `@shivaedev/sql`: `invalidateOnCommit` takes the keys of a collection, such as `notes.list`, `notes.item(id)` or `notes.bucket.listId(id)`, and no longer any value. A name written as text kept compiling after its collection was renamed, and live updates stopped without a word. Pass the collection's key instead, and type a helper that hands keys on as `readonly Key[]` from `@shivaedev/changes/keys.ts`.

## 0.113.1 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.6 to 0.54.7.
- Update `@shivaedev/calendar` from 0.2.11 to 0.2.12.
- Update `@shivaedev/email` from 0.19.12 to 0.19.13.
- Update `@shivaedev/feedback` from 0.3.16 to 0.3.17.
- Update `@shivaedev/identity` from 0.80.0 to 0.80.1.
- Update `@shivaedev/jobs` from 0.67.0 to 0.67.1.
- Update `@shivaedev/mcp` from 0.26.3 to 0.26.4.
- Update `@shivaedev/native` from 0.24.5 to 0.24.6.
- Update `@shivaedev/photos` from 0.3.9 to 0.3.10.
- Update `@shivaedev/push` from 0.8.6 to 0.8.7.
- Update `@shivaedev/react` from 0.105.3 to 0.105.4.
- Update `@shivaedev/server` from 0.81.2 to 0.81.3.
- Update `@shivaedev/sql` from 0.77.1 to 0.77.2.
- Update `@shivaedev/webhooks` from 0.18.6 to 0.18.7.

## 0.113.0 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.5 to 0.54.6.
- Update `@shivaedev/email` from 0.19.11 to 0.19.12.
- Update `@shivaedev/feedback` from 0.3.15 to 0.3.16.
- Update `@shivaedev/identity` from 0.79.1 to 0.80.0.
- Update `@shivaedev/mcp` from 0.26.2 to 0.26.3.
- Update `@shivaedev/native` from 0.24.4 to 0.24.5.
- Update `@shivaedev/photos` from 0.3.8 to 0.3.9.
- Update `@shivaedev/push` from 0.8.5 to 0.8.6.
- Update `@shivaedev/react` from 0.105.2 to 0.105.3.
- Update `@shivaedev/server` from 0.81.1 to 0.81.2.

### Breaking

- `@shivaedev/identity`: An app registers people's time zone, language and units with one line, `export const preferencesRegistration = accountPreferences() satisfies AppModule`, with `accountPreferences` from `@shivaedev/identity/server/accountPreferences.ts`. It makes its own tables, so `accountPreferencesMigration` and `pastZonesMigration` are gone. Delete the migrations that only ran them; tables that exist stay as they are. A migration of yours that works with these tables creates `identity_account_preferences (id text primary key, locale text not null, timezone text not null, units text not null)` itself. `accountPreferences({ dayStart: 240 })` replaces `AccountDayStart` in the registration. The store and the clock join the `ports`, so the services and the ports of every module can use them. Edit the migration in place: where it ran already, it does not run again.

## 0.112.1 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.4 to 0.54.5.
- Update `@shivaedev/email` from 0.19.10 to 0.19.11.
- Update `@shivaedev/feedback` from 0.3.14 to 0.3.15.
- Update `@shivaedev/identity` from 0.79.0 to 0.79.1.
- Update `@shivaedev/mcp` from 0.26.1 to 0.26.2.
- Update `@shivaedev/native` from 0.24.3 to 0.24.4.
- Update `@shivaedev/photos` from 0.3.7 to 0.3.8.
- Update `@shivaedev/push` from 0.8.4 to 0.8.5.
- Update `@shivaedev/react` from 0.105.1 to 0.105.2.
- Update `@shivaedev/server` from 0.81.0 to 0.81.1.

## 0.112.0 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.4 to 0.10.5.
- Update `@shivaedev/admin` from 0.54.3 to 0.54.4.
- Update `@shivaedev/calendar` from 0.2.10 to 0.2.11.
- Update `@shivaedev/changes` from 0.20.0 to 0.20.1.
- Update `@shivaedev/command` from 0.4.1 to 0.4.2.
- Update `@shivaedev/contract` from 0.84.1 to 0.84.2.
- Update `@shivaedev/discord` from 0.12.2 to 0.12.3.
- Update `@shivaedev/email` from 0.19.9 to 0.19.10.
- Update `@shivaedev/environment` from 0.4.0 to 0.4.1.
- Update `@shivaedev/errors` from 0.26.0 to 0.26.1.
- Update `@shivaedev/feedback` from 0.3.13 to 0.3.14.
- Update `@shivaedev/files` from 0.1.1 to 0.1.2.
- Update `@shivaedev/form` from 0.31.1 to 0.31.2.
- Update `@shivaedev/github` from 0.33.3 to 0.33.4.
- Update `@shivaedev/http` from 0.26.1 to 0.26.2.
- Update `@shivaedev/identity` from 0.78.1 to 0.79.0.
- Update `@shivaedev/jobs` from 0.66.3 to 0.67.0.
- Update `@shivaedev/local-postgres` from 0.21.0 to 0.21.1.
- Update `@shivaedev/mcp` from 0.26.0 to 0.26.1.
- Update `@shivaedev/native` from 0.24.2 to 0.24.3.
- Update `@shivaedev/photos` from 0.3.6 to 0.3.7.
- Update `@shivaedev/push` from 0.8.3 to 0.8.4.
- Update `@shivaedev/rate-limit` from 0.11.4 to 0.11.5.
- Update `@shivaedev/react` from 0.105.0 to 0.105.1.
- Update `@shivaedev/server` from 0.80.10 to 0.81.0.
- Update `@shivaedev/service` from 0.11.0 to 0.11.1.
- Update `@shivaedev/sql` from 0.77.0 to 0.77.1.
- Update `@shivaedev/webhooks` from 0.18.5 to 0.18.6.

### Breaking

- `@shivaedev/server`: A module of an app with sessions says who may call it, with a `middleware` or a `subject`. Without one its commands were open to everybody, and `webHost` is now a type error that names the calls. Add `middleware: AuthenticatedUser`, or `middleware: MaybeAuthenticated` where a visitor may call too. An app with `policy: "loopback"` changes nothing.

## 0.111.0 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.2 to 0.54.3.
- Update `@shivaedev/contract` from 0.84.0 to 0.84.1.
- Update `@shivaedev/email` from 0.19.8 to 0.19.9.
- Update `@shivaedev/feedback` from 0.3.12 to 0.3.13.
- Update `@shivaedev/identity` from 0.78.0 to 0.78.1.
- Update `@shivaedev/mcp` from 0.25.3 to 0.26.0.
- Update `@shivaedev/native` from 0.24.1 to 0.24.2.
- Update `@shivaedev/photos` from 0.3.5 to 0.3.6.
- Update `@shivaedev/push` from 0.8.2 to 0.8.3.
- Update `@shivaedev/react` from 0.104.1 to 0.105.0.
- Update `@shivaedev/server` from 0.80.9 to 0.80.10.

### Breaking

- `@shivaedev/mcp`: `mcpTools(toolkit, handlers)` from `@shivaedev/mcp/mcpTools.ts` replaces `toolHandlers`. It registers the tools too, and takes the services that the handlers use from their types. Write `mcpTools(NoteTools, handlers)` for `McpServer.toolkit(NoteTools).pipe(Layer.provide(toolHandlers(NoteTools, handlers)))`, and delete `dependencies` from each `Tool.make` that only MCP serves. Handlers that an Effect builds go through `Layer.unwrap`.

## 0.110.0 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.1 to 0.54.2.
- Update `@shivaedev/contract` from 0.83.0 to 0.84.0.
- Update `@shivaedev/email` from 0.19.7 to 0.19.8.
- Update `@shivaedev/feedback` from 0.3.11 to 0.3.12.
- Update `@shivaedev/identity` from 0.77.1 to 0.78.0.
- Update `@shivaedev/mcp` from 0.25.2 to 0.25.3.
- Update `@shivaedev/native` from 0.24.0 to 0.24.1.
- Update `@shivaedev/photos` from 0.3.4 to 0.3.5.
- Update `@shivaedev/push` from 0.8.1 to 0.8.2.
- Update `@shivaedev/react` from 0.104.0 to 0.104.1.
- Update `@shivaedev/server` from 0.80.8 to 0.80.9.

### Breaking

- `@shivaedev/contract`: A `$changes` stream follows exactly one query. Bound clients already open one stream for each query, so only a client that calls `$changes` itself with several queries must open several streams. `querySubscription` takes that one reference and leaves the read policy to the query's run.
- `@shivaedev/contract`: `liveServerLayer` is gone. Provide `LiveServer.layer` from `@shivaedev/contract/live-server/service.ts`. `LiveDispatcher`, `LiveHint` in `live.ts`, `compareQueries`, `liveHintQueue` and `resolveQueries` are gone as well, and `LiveServer.register` gives hints that say only why to read again.
- `@shivaedev/identity`: `resolveChanges` takes one query reference instead of a list.

## 0.109.0 - 2026-12-31

### Changed

- Update `@shivaedev/native` from 0.23.0 to 0.24.0.
- Update `@shivaedev/push` from 0.8.0 to 0.8.1.

### Breaking

- `@shivaedev/native`: On Android, `NotificationSection` leaves the sound to the phone's settings, which it opens. It has a switch only for a kind that starts off or that the person chose in the app. A story of an Android phone that chose in a kind's list turns its switch instead.
- `@shivaedev/native`: A kind that somebody set to "Silent" on an Android phone rings there again after the next store release. They silence it in the phone's settings.

## 0.108.0 - 2026-12-31

### Changed

- Update `@shivaedev/admin` from 0.54.0 to 0.54.1.
- Update `@shivaedev/feedback` from 0.3.10 to 0.3.11.
- Update `@shivaedev/mcp` from 0.25.1 to 0.25.2.
- Update `@shivaedev/native` from 0.22.0 to 0.23.0.
- Update `@shivaedev/photos` from 0.3.3 to 0.3.4.
- Update `@shivaedev/push` from 0.7.0 to 0.8.0.
- Update `@shivaedev/react` from 0.103.3 to 0.104.0.
- Update `@shivaedev/server` from 0.80.7 to 0.80.8.

### Breaking

- `@shivaedev/push`: Run `pnpm migrate` for the new column `silent` of `push_choices`.
- `@shivaedev/native`: `NotificationSection` lets a person choose "With sound", "Silent" or "Off" for each kind of news. A test that pressed the switch of a kind selects in the list of that name instead. A kind with `urgency: "quiet"` keeps its switch.
- `@shivaedev/push`: Run `pnpm migrate` for the new columns `token` and `sealed` of `push_standing`.
- `@shivaedev/native`: An app with the `push` part asks Apple for one more right. Before the next `release ios`, tick **Time Sensitive Notifications** on the app's own App ID. An `ios.entitlements` of your own that names `com.apple.developer.usernotifications.time-sensitive` goes away.

## 0.107.0 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.3 to 0.10.4.
- Update `@shivaedev/admin` from 0.53.6 to 0.54.0.
- Update `@shivaedev/calendar` from 0.2.9 to 0.2.10.
- Update `@shivaedev/contract` from 0.82.0 to 0.83.0.
- Update `@shivaedev/discord` from 0.12.1 to 0.12.2.
- Update `@shivaedev/email` from 0.19.6 to 0.19.7.
- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.
- Update `@shivaedev/feedback` from 0.3.9 to 0.3.10.
- Update `@shivaedev/files` from 0.1.0 to 0.1.1.
- Update `@shivaedev/form` from 0.31.0 to 0.31.1.
- Update `@shivaedev/github` from 0.33.2 to 0.33.3.
- Update `@shivaedev/http` from 0.26.0 to 0.26.1.
- Update `@shivaedev/identity` from 0.77.0 to 0.77.1.
- Update `@shivaedev/jobs` from 0.66.2 to 0.66.3.
- Update `@shivaedev/mcp` from 0.25.0 to 0.25.1.
- Update `@shivaedev/native` from 0.21.0 to 0.22.0.
- Update `@shivaedev/photos` from 0.3.2 to 0.3.3.
- Update `@shivaedev/push` from 0.6.0 to 0.7.0.
- Update `@shivaedev/rate-limit` from 0.11.3 to 0.11.4.
- Update `@shivaedev/react` from 0.103.2 to 0.103.3.
- Update `@shivaedev/server` from 0.80.6 to 0.80.7.
- Update `@shivaedev/sql` from 0.76.0 to 0.77.0.
- Update `@shivaedev/webhooks` from 0.18.4 to 0.18.5.

### Breaking

- `@shivaedev/errors`: Replace `problemDetails` with `problemResponse`, which answers the request itself. Change `ProblemDetails.toResponse(problemDetails(failure))` to `problemResponse(failure)`, import it from `@shivaedev/errors/problemResponse.ts` and drop the import of `effect/http/ProblemDetails`.
- `@shivaedev/native`: An app with the `push` part has one more extension on the iPhone. Before the next `release ios`, register an App ID with `.standing` behind your `id`, and turn on **Broadcast Capability** under Push Notifications of the app's own App ID. [Set push up once](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#set-push-up-once) has the steps.
- `@shivaedev/push`: Run `pnpm migrate` for the new table `push_standing` and the new column `starts` of `push_devices`. An app whose own migration made the push tables gets both the same way.

## 0.106.0 - 2026-12-30

### Changed

- Update `@shivaedev/email` from 0.19.5 to 0.19.6.
- Update `@shivaedev/feedback` from 0.3.8 to 0.3.9.
- Update `@shivaedev/native` from 0.20.5 to 0.21.0.
- Update `@shivaedev/push` from 0.5.4 to 0.6.0.
- Update `@shivaedev/server` from 0.80.5 to 0.80.6.

### Breaking

- `@shivaedev/push`: The type `PushMessage` moves out of `@shivaedev/push/server/definePush.ts`; import it from `@shivaedev/push/server/PushMessage.ts`.

## 0.105.0 - 2026-12-28

### Changed

- Update `@shivaedev/admin` from 0.53.5 to 0.53.6.
- Update `@shivaedev/email` from 0.19.4 to 0.19.5.
- Update `@shivaedev/feedback` from 0.3.7 to 0.3.8.
- Update `@shivaedev/github` from 0.33.1 to 0.33.2.
- Update `@shivaedev/identity` from 0.76.2 to 0.77.0.
- Update `@shivaedev/mcp` from 0.24.3 to 0.25.0.
- Update `@shivaedev/native` from 0.20.4 to 0.20.5.
- Update `@shivaedev/photos` from 0.3.1 to 0.3.2.
- Update `@shivaedev/push` from 0.5.3 to 0.5.4.
- Update `@shivaedev/react` from 0.103.1 to 0.103.2.
- Update `@shivaedev/server` from 0.80.4 to 0.80.5.
- Update `@shivaedev/webhooks` from 0.18.3 to 0.18.4.

### Breaking

- `@shivaedev/mcp`: Rename `CopiedAddress` to `CopiedText`; import `@shivaedev/mcp/client/CopiedText.ts` and pass `text` instead of `address`.

## 0.104.0 - 2026-12-26

### Added

- Bring `@shivaedev/files`.

## 0.103.0 - 2026-12-26

### Changed

- Update `@shivaedev/admin` from 0.53.3 to 0.53.4.
- Update `@shivaedev/contract` from 0.81.1 to 0.82.0.
- Update `@shivaedev/email` from 0.19.2 to 0.19.3.
- Update `@shivaedev/feedback` from 0.3.5 to 0.3.6.
- Update `@shivaedev/form` from 0.30.0 to 0.31.0.
- Update `@shivaedev/identity` from 0.76.0 to 0.76.1.
- Update `@shivaedev/mcp` from 0.24.1 to 0.24.2.
- Update `@shivaedev/native` from 0.20.2 to 0.20.3.
- Update `@shivaedev/photos` from 0.2.1 to 0.3.0.
- Update `@shivaedev/push` from 0.5.1 to 0.5.2.
- Update `@shivaedev/react` from 0.102.1 to 0.103.0.
- Update `@shivaedev/server` from 0.80.2 to 0.80.3.

### Breaking

- `@shivaedev/photos`: `photoDraft` is gone. Call `usePhotos()` and pass its result to the form as `attachments: { photos }` with `keepText: true`; `onSuccess: photos.clear` is no longer needed.
- `@shivaedev/react`: `submission` moved from `@shivaedev/react/submission.ts` to `@shivaedev/react/client/submission.ts`.
- `@shivaedev/form`: `DraftPersistence` needs `files`, the place where the files of a draft are stored. An app that uses `useCreate` and `useEditor` changes nothing.

## 0.102.2 - 2026-12-26

### Changed

- Update `@shivaedev/server` from 0.80.1 to 0.80.2.

## 0.102.1 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.53.2 to 0.53.3.
- Update `@shivaedev/feedback` from 0.3.4 to 0.3.5.
- Update `@shivaedev/mcp` from 0.24.0 to 0.24.1.
- Update `@shivaedev/native` from 0.20.1 to 0.20.2.
- Update `@shivaedev/photos` from 0.2.0 to 0.2.1.
- Update `@shivaedev/react` from 0.102.0 to 0.102.1.
- Update `@shivaedev/server` from 0.80.0 to 0.80.1.

## 0.102.0 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.53.1 to 0.53.2.
- Update `@shivaedev/calendar` from 0.2.7 to 0.2.8.
- Update `@shivaedev/changes` from 0.19.0 to 0.20.0.
- Update `@shivaedev/contract` from 0.81.0 to 0.81.1.
- Update `@shivaedev/email` from 0.19.1 to 0.19.2.
- Update `@shivaedev/feedback` from 0.3.3 to 0.3.4.
- Update `@shivaedev/identity` from 0.75.0 to 0.76.0.
- Update `@shivaedev/jobs` from 0.66.1 to 0.66.2.
- Update `@shivaedev/mcp` from 0.23.6 to 0.24.0.
- Update `@shivaedev/native` from 0.20.0 to 0.20.1.
- Update `@shivaedev/photos` from 0.1.11 to 0.2.0.
- Update `@shivaedev/push` from 0.5.0 to 0.5.1.
- Update `@shivaedev/react` from 0.101.0 to 0.102.0.
- Update `@shivaedev/server` from 0.79.0 to 0.80.0.
- Update `@shivaedev/sql` from 0.75.0 to 0.76.0.
- Update `@shivaedev/webhooks` from 0.18.1 to 0.18.2.

### Breaking

- `@shivaedev/changes`: a channel from `makeChannel` no longer has `Observer` and `CommittedSink`, and `@shivaedev/changes/observe.ts` is gone. Watch the changes inside `publish`, and pass what should run after a commit as the option `publishCommitted`.
- `@shivaedev/sql`: `ChangeObserver` runs as part of the delivery, so an observer that throws now stops that delivery, and the error is logged.
- `@shivaedev/mcp`: An app with an endpoint for AI clients declares its auth once. `mcpProvider()` and `betterAuthMcp` take no `resource`: the endpoint is `/mcp` under `PUBLIC_URL`.

  ```ts
  // Before
  export const AppAuth = defineAuth({ defaultRole: "member", options: {}, roles: AppAccess });
  export const mcpAuth = (resource: string) => ({ ...AppAuth, options: { ...AppAuth.options, plugins: [jwt(), mcpProvider({ resource })] } });
  export const DeclaredAuth = mcpAuth("https://app.example.com/mcp");

  const mounted = yield* betterAuthMount(mcpAuth(resource), { emails });
  const mcp = yield* betterAuthMcp({ audiences, mounted, name: "Notes", resource, version: "1" });

  // After
  export const AppAuth = defineAuth({ defaultRole: "member", options: { plugins: [jwt(), mcpProvider()] }, roles: AppAccess });

  const mounted = yield* betterAuthMount(AppAuth, { emails });
  const mcp = yield* betterAuthMcp({ audiences, mounted, name: "Notes", version: "1" });
  ```

  Write `AppAuth` wherever `DeclaredAuth` stood. If your endpoint had another path, people connect their client again at `/mcp`. If an old migration of yours calls `migrateBetterAuth(AppAuth)`, give it a copy of the declaration without the new plugins, or a new database gets their tables twice.
- `@shivaedev/identity`: `betterAuthOauthProvider` takes `resourcePath`, such as `"/mcp"`, instead of `resource`. `betterAuthMount` puts your address in front of it.
- `@shivaedev/identity`: `session.expiresIn` is no longer an option of `defineAuth`, because every app keeps people signed in for the same time. Delete it.
- `@shivaedev/react`: `useNow` takes a question about the time in place of an interval and answers it: `useNow((now) => logicalDay(new Date(now), timeZone))`. It asks every minute and renders only when the answer has changed, so a page that needs the day renders at midnight and no longer every minute. Move what you compute from `now` into the function. An answer that is an array or an object counts as changed when its content differs. A running clock passes `"1 second"` as the second argument: `useNow((now) => Math.floor((now - startedAt) / 1000), "1 second")`.
- `@shivaedev/react`: `signIn` and `signUp` of `makeAuth` read the new session themselves before they answer. Remove the `useSessionRecheck()` that your sign-in and sign-up pages call afterwards. `run` of the two now needs `AtomRegistry`, which every hook of this package gives. An app that calls `accountClient` itself keeps the recheck.
- `@shivaedev/react`: `AuthSession` has an `end` next to `refresh`: it makes the app signed out without asking the server. `authSession` and `makeAuth` give it. A test that builds the `session` of `SessionApp` by hand adds `end: Effect.succeed(null)`.
- `@shivaedev/sql`: `makeRepository` takes no `spanPrefix`. Delete it. The spans of a repository carry its table's name, such as `notes.findMany`.

## 0.101.0 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.53.0 to 0.53.1.
- Update `@shivaedev/calendar` from 0.2.6 to 0.2.7.
- Update `@shivaedev/discord` from 0.11.6 to 0.12.0.
- Update `@shivaedev/email` from 0.19.0 to 0.19.1.
- Update `@shivaedev/feedback` from 0.3.2 to 0.3.3.
- Update `@shivaedev/form` from 0.29.1 to 0.30.0.
- Update `@shivaedev/identity` from 0.74.0 to 0.75.0.
- Update `@shivaedev/jobs` from 0.66.0 to 0.66.1.
- Update `@shivaedev/mcp` from 0.23.5 to 0.23.6.
- Update `@shivaedev/native` from 0.19.0 to 0.20.0.
- Update `@shivaedev/photos` from 0.1.10 to 0.1.11.
- Update `@shivaedev/push` from 0.4.9 to 0.5.0.
- Update `@shivaedev/react` from 0.100.0 to 0.101.0.
- Update `@shivaedev/server` from 0.78.0 to 0.79.0.
- Update `@shivaedev/sql` from 0.74.0 to 0.75.0.
- Update `@shivaedev/webhooks` from 0.18.0 to 0.18.1.

### Breaking

- `@shivaedev/discord`: `gateway.run` takes the intents as its first argument: `gateway.run(intents, handler)`. `DiscordConfig` holds only `apiUrl`, so a Layer that set the intents goes, and a test gives `{ apiUrl: discord.server.url }`.
- `@shivaedev/discord`: The gateway opens its own socket. Remove `webSocketLayer`, which is gone. A test still provides `GatewayTransport`, now a `Context.Reference`.
- `@shivaedev/push`: `definePush` needs `news`, which names each kind of notification once with its label and its message, and `Push.send(owner, message)` is now `Push.send(owner, kind, about)`. Move the texts of your messages into `news`. An app that already stores such choices copies them in a migration that first runs `pushTables.apply` from `@shivaedev/push/server/pushTables.ts` and then inserts a row with `owner`, `kind` and `wanted` into `push_choices` for each choice that differs from the kind's start or that the person was asked about.
- `@shivaedev/identity`: `betterAuthMount` no longer returns `revokeUnadmitted`. Delete the line that runs it: whoever you took off `signIn.accounts` still loses their sessions at their next request, and their open live connections end at the next change.

## 0.100.0 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.52.0 to 0.53.0.
- Update `@shivaedev/calendar` from 0.2.5 to 0.2.6.
- Update `@shivaedev/contract` from 0.80.0 to 0.81.0.
- Update `@shivaedev/discord` from 0.11.5 to 0.11.6.
- Update `@shivaedev/email` from 0.18.1 to 0.19.0.
- Update `@shivaedev/feedback` from 0.3.1 to 0.3.2.
- Update `@shivaedev/github` from 0.32.5 to 0.33.0.
- Update `@shivaedev/http` from 0.24.0 to 0.25.0.
- Update `@shivaedev/identity` from 0.73.0 to 0.74.0.
- Update `@shivaedev/jobs` from 0.65.0 to 0.66.0.
- Update `@shivaedev/mcp` from 0.23.4 to 0.23.5.
- Update `@shivaedev/native` from 0.18.8 to 0.19.0.
- Update `@shivaedev/photos` from 0.1.9 to 0.1.10.
- Update `@shivaedev/push` from 0.4.8 to 0.4.9.
- Update `@shivaedev/react` from 0.99.0 to 0.100.0.
- Update `@shivaedev/server` from 0.77.0 to 0.78.0.
- Update `@shivaedev/webhooks` from 0.17.14 to 0.18.0.

### Breaking

- `@shivaedev/http`: `makeApiClient` makes one client for the whole API, and each call names the Schema of its answer. Move `schema` from the options into the calls: `makeApiClient({ source, bodyLimit })`, then `client.read(request, Food)` and `client.write(request, Food)`. `send(request)` stays as it is, and a client that only sends needs no schema. Clients that differed only in their schema become one; give it the largest `bodyLimit` of them. With `cacheFor`, keep the schema in a constant, because an answer is kept per request and schema. The type is now `ApiClient<TError>`, and a schema whose decoding needs an Effect service is no longer accepted.
- `@shivaedev/github`: `getIssue`, `getPullRequest`, `getCommit`, `compareCommits`, `getTree`, `getCollaboratorPermission`, `write`, `graphql` and the lists no longer take a byte limit, and `GitHubConfig` has no `responseByteLimit`. Every answer may now hold 32 MiB, so remove the limits you passed. `read` still takes a lower one as its second argument.
- `@shivaedev/github`: `list` is gone. Use `listBounded`, which decodes the items and takes the number of pages, or `listIssues`, `listCommits` and `listPullRequestFiles`.
- `@shivaedev/github`: `listIssues`, `listCommits` and `listPullRequestFiles` take no `onDecodeError` and no `arrayKey`, and `listPullRequestFiles` no `query`. If you need one of them, call `listBounded` with the path.
- `@shivaedev/github`: `graphql` answers without `body`. Read the answer with `decode`, which gives `data` and `errors`.
- `@shivaedev/github`: The `beforeRequest` hook and `observations()` are gone. A spent rate limit fails with `GitHubRateLimited` and its `retryAt`. To see what is left, call `read("/rate_limit")`, which GitHub does not count.
- `@shivaedev/github`: `GitHubToken.layerOrCli()` and `GitHubTokenError` are gone. Set `GH_TOKEN`, for example with `GH_TOKEN=$(gh auth token)`, and use `GitHubToken.layer()`.
- `@shivaedev/github`: GraphQL calls go to `/graphql` on the client's own `apiUrl`. The `apiUrl` option of a single call and the other address of a GitHub Enterprise server are gone.
- `@shivaedev/github`: `GitHubArtifactExtractionError` has no `reason`. It always means that the archive cannot be read.
- `@shivaedev/github`: Import `PullRequestComment` from `PullRequestComment.ts` instead of `stickyCommentSchemas.ts`, which is gone with the `StickyComment` schema.
- `@shivaedev/admin`: `adminPages(…).handlers` no longer brings the permission checks of its pages, because the host does. Only a server without `webHost` that calls `adminPages` itself is affected: provide `permissionLayer(YourPermission)` from `@shivaedev/identity/server/permissionLayer.ts` beside the handlers.
- `@shivaedev/identity`: The `capture` command of `identity.accountPreferences` is gone. `betterAuthMount` with `accountPreferences: true` stores a browser's time zone and locale at sign-in; a story that called `capture` calls `set`. `set` also replaces what is already saved, so drop a `capture` that came second.
- `@shivaedev/identity`: `/api/auth` no longer answers `list-sessions`, `revoke-session`, `revoke-sessions`, `revoke-other-sessions` and `update-session`. The Sessions page of the admin area lists and ends sessions.
- `@shivaedev/jobs`: `enqueue` takes only `id` and `startAfter`. Set retries and `expireInSeconds` under the queue's `queue`, and delete `singletonKey`: a queue with a `policy` names its `key` instead, and jobs already waiting under the old key do not hold back new ones.
- `@shivaedev/jobs`: A schedule's `schedule` takes only `tz`. Retries go under `queue`. A schedule that had a `key` keeps its old timetable in the database next to the new one, so give it a new name and list the old one and its `-dlq` in `retired`.
- `@shivaedev/jobs`: `runScheduleNow` needs only the schedule's `name`, and `PgBossNotFoundError` has no `key`.
- `@shivaedev/jobs`: `RetryOptions` is gone, use `QueueOptions`. `ScheduleOptions` comes from `@shivaedev/jobs/server/ScheduleOptions.ts`.
- `@shivaedev/webhooks`: `webhookJob` takes only `id` and `startAfter`, like `enqueue`.
- `@shivaedev/identity`: `UserDirectory.list` answers the newest person first, and its `cursor` and `next` are a `UserCursor` from `@shivaedev/identity/users.ts` in place of a string. A loop that hands `next` back as `cursor` only changes the type of its variable.
- `@shivaedev/jobs`: A worker takes one job at a time instead of ten, and `batchSize` is gone. Delete it from `worker`, and delete `worker: { batchSize: 1 }` whole. To work through many quick jobs faster, raise `localConcurrency`.
- `@shivaedev/jobs`: `PgBossClient` no longer lists `complete` and `fail`, and `JobTarget` is gone. A client you supply through `JobsClientFactory` can drop both methods.
- `@shivaedev/email`: `resendMailerLayer()` reads `RESEND_API_KEY` and takes no `Config` for a key of another name. Name the setting `RESEND_API_KEY` and use `mailerLayer(mailLook)`.
- `@shivaedev/native`: `NoticeHost` offers what the `storeUpdates` part finds in the store, in the notice for a new version. An app with `updates` as well no longer offers the same store build twice. `storeUpdate` and `updateFromStore` from `client/storeUpdate.ts` are gone: delete the component that showed them.
- `@shivaedev/contract`: `NewerPage` also has `hostIsAhead`, which says whether the host already serves a newer page, and `by` can be `"download"` or `"install"`.
- `@shivaedev/contract`: `readsCollections` is gone from `query`. Name the tables in `reads`, which does the same: `reads: () => [notes.list]` in place of `reads: () => [], readsCollections: [notes]`. A query that reads through a repository needs neither.
- `@shivaedev/identity`: `permissionReadPolicy` moved here from `@shivaedev/contract/permissionReadPolicy.ts`. Import it from `@shivaedev/identity/server/permissionReadPolicy.ts`. It asks for the permission itself. Write `readPolicy: permissionReadPolicy(ManageNotes.any)` in place of `permissionReadPolicy(ManageNotes.any, (required) => Effect.map(SessionUser, (user) => hasPermission(user.permissions, required)))`. A policy that asks something else is a plain function: `readPolicy: (payload, viewer) => …`.
- `@shivaedev/react`: `queryRoute(…)` no longer returns `useRetry`. A route without an `errorComponent` of its own shows Retry already. In an `errorComponent`, call `registry.refresh(query)` and then `router.invalidate()`.
- `@shivaedev/jobs`: `PgBossInspection` has `unfinishedJobs(queues)` in place of `busy(queues)`: every job of these queues that is not completed or cancelled, with `due` for one that a worker can take now. `busy` was true when a job was `due` or its `state` was `"active"`.
- `@shivaedev/server`: A module's operations use Identity's `OauthGrants` and `UserDirectory` without a line in the registration, so `applicationServices` and `@shivaedev/server/applicationServices.ts` are gone. Delete the field: `{ module: ConnectedClients } satisfies AppModule` is the whole registration of the connected clients. The host still does not compile when the app's sign-in leaves such a service out. A service of your own goes into the registration's `services` or `ports`.
- `@shivaedev/webhooks`: The route deletes receipts older than 30 days itself, so `webhookReceiptRetention` and `server/receiptRetention.ts` are gone. Remove it from your jobs. An app that never had it no longer keeps every receipt forever.
- `@shivaedev/identity`: `UserDirectory.signUpsSince` returns when each person joined, by user id, instead of how many joined. Read `.size` for the number.

## 0.99.0 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.51.0 to 0.52.0.
- Update `@shivaedev/calendar` from 0.2.4 to 0.2.5.
- Update `@shivaedev/changes` from 0.18.1 to 0.19.0.
- Update `@shivaedev/contract` from 0.79.2 to 0.80.0.
- Update `@shivaedev/email` from 0.18.0 to 0.18.1.
- Update `@shivaedev/feedback` from 0.3.0 to 0.3.1.
- Update `@shivaedev/identity` from 0.72.4 to 0.73.0.
- Update `@shivaedev/jobs` from 0.64.0 to 0.65.0.
- Update `@shivaedev/mcp` from 0.23.3 to 0.23.4.
- Update `@shivaedev/native` from 0.18.7 to 0.18.8.
- Update `@shivaedev/photos` from 0.1.8 to 0.1.9.
- Update `@shivaedev/push` from 0.4.7 to 0.4.8.
- Update `@shivaedev/react` from 0.98.0 to 0.99.0.
- Update `@shivaedev/server` from 0.76.5 to 0.77.0.
- Update `@shivaedev/sql` from 0.73.0 to 0.74.0.
- Update `@shivaedev/webhooks` from 0.17.13 to 0.17.14.

### Breaking

- `@shivaedev/admin`: `adminScreen` takes the screen's components directly instead of a function that returns them. Before: `adminScreen(page, () => ({ component: View }))`. After: `adminScreen(page, { component: View })`. A view gets its client with `useClient(page.contract)`.
- `@shivaedev/admin`: `client/SessionsView.tsx` replaces `client/SessionsView.ts` and `client/SignedInSessions.tsx`. It takes no props, reads the sessions itself and signs out a person who ends their own session.
- `@shivaedev/sql`: `readSql` no longer fails with `MultiColumnKeyParameter`. A composite row key that is bound as one parameter still never reaches the database: the read now stops with a defect that has the same message, and the editor no longer marks it. Delete a `catchTag` for it, bind each column's value and declare the key in the query's `reads`.
- `@shivaedev/changes`: Remove the types `CompositeItemKey` and `SingleColumnItemKey`. `collection(…).item(id)` returns `ItemKey` for every id.
- `@shivaedev/contract`: An operation's `rejections` takes tagged error classes only. Write `class Missing extends Schema.TaggedError<Missing>()("Missing", { id: Schema.Number }) {}` and `rejections: { Missing }` in place of `rejections: { Missing: { id: Schema.Number } }`.
- `@shivaedev/contract`: An operation has no `reject` and no `Rejection` any more. Write `yield* new Missing({ id })` in place of `yield* operation.reject.Missing({ id })`.
- `@shivaedev/server`: `MAX_BODY_SIZE` is no longer read. Pass `maxBodySize` to `webHost` instead; without it a body may be 1 MiB large, as before.
- `@shivaedev/server`: `APP_NAME` is no longer read. The channel for live updates always takes its name from the name of the database, unless `config.changes.channel` names one.
- `@shivaedev/server`: The variables for traces alone, `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`, `OTEL_EXPORTER_OTLP_TRACES_PROTOCOL` and `OTEL_EXPORTER_OTLP_TRACES_TIMEOUT`, are no longer read. Set `OTEL_EXPORTER_OTLP_ENDPOINT`, without `/v1/traces`, `OTEL_EXPORTER_OTLP_PROTOCOL` and `OTEL_EXPORTER_OTLP_TIMEOUT`. What Railway sets works as before.
- `@shivaedev/server`: A service's name comes from `OTEL_SERVICE_NAME` alone, no longer from `service.name` in `OTEL_RESOURCE_ATTRIBUTES`. The other attributes there still arrive.
- `@shivaedev/jobs`: Migrating a database that last ran a release before 0.61.0 no longer switches off the trigger `effect_job_changed`, which announces every job change to nobody. Migrate such a database once with 0.64.0 first.
- `@shivaedev/sql`: Remove `deleteBatched` from repositories. Delete with SQL inside `transact` and announce the table once with `invalidateOnCommit([table.list])`, or use `delete({ … })` with a filter when the rows are few. A run that must not overlap another one takes `advisoryXactLock` first.
- `@shivaedev/admin`: The Jobs page and `list_failed_jobs` read every figure with the operation `health`. The operation `counts`, `QueueCounts`, `jobsKeys.counts` and `RegisteredQueues.counts` are gone; a queue's figures are in `health().jobs`.
- `@shivaedev/identity`: Remove `Authenticated` and `authenticatedLayer`. Write `AuthenticatedUser` and `authenticatedUserLayer` instead; they provide `Identity` as before, and the signed-in user beside it.
- `@shivaedev/sql`: Remove the second argument of `clientOptions`, `{ snakeCase }`. For columns that are named like the fields, pass `transformQueryNames: identity` and `transformResultNames: identity` in the first one.
- `@shivaedev/react`: `screenPending` moved to `@shivaedev/test-story/client/screenPending.ts`. Import it from there; it is called as before.
- `@shivaedev/identity`: Remove `revokeAllClients` from `OauthGrants`. End each connection with `revokeClient(userId, clientId)` for the clients that `list(userId)` names. A new password still ends all of them.
- `@shivaedev/identity`: `AuthFailureCode` no longer lists the codes of Better Auth that no form can act on, such as `USER_ALREADY_HAS_PASSWORD`. The client reports those as `UNKNOWN`, with the original in `cause`.

## 0.98.0 - 2026-12-25

### Changed

- Update `@shivaedev/access` from 0.10.2 to 0.10.3.
- Update `@shivaedev/admin` from 0.50.8 to 0.51.0.
- Update `@shivaedev/calendar` from 0.2.3 to 0.2.4.
- Update `@shivaedev/contract` from 0.79.1 to 0.79.2.
- Update `@shivaedev/discord` from 0.11.4 to 0.11.5.
- Update `@shivaedev/email` from 0.17.9 to 0.18.0.
- Update `@shivaedev/errors` from 0.25.1 to 0.25.2.
- Update `@shivaedev/feedback` from 0.2.9 to 0.3.0.
- Update `@shivaedev/form` from 0.29.0 to 0.29.1.
- Update `@shivaedev/github` from 0.32.4 to 0.32.5.
- Update `@shivaedev/http` from 0.23.0 to 0.24.0.
- Update `@shivaedev/identity` from 0.72.3 to 0.72.4.
- Update `@shivaedev/jobs` from 0.63.1 to 0.64.0.
- Update `@shivaedev/mcp` from 0.23.2 to 0.23.3.
- Update `@shivaedev/native` from 0.18.6 to 0.18.7.
- Update `@shivaedev/photos` from 0.1.7 to 0.1.8.
- Update `@shivaedev/push` from 0.4.6 to 0.4.7.
- Update `@shivaedev/rate-limit` from 0.11.2 to 0.11.3.
- Update `@shivaedev/react` from 0.97.0 to 0.98.0.
- Update `@shivaedev/server` from 0.76.4 to 0.76.5.
- Update `@shivaedev/sql` from 0.72.1 to 0.73.0.
- Update `@shivaedev/webhooks` from 0.17.12 to 0.17.13.

### Breaking

- `@shivaedev/email`: The three confirmation mails of `authEmailQueue` open `/confirm-email` instead of confirming at Better Auth's own address. Add `confirmEmailPage({ frame })` from `@shivaedev/react` to your client modules, where `frame` is a component that takes a `title`, a `description` and `children`. An app that has its own page for these links deletes it, together with its `ApproveEmailChange`, `ConfirmAccount` and `ConfirmNewAddress` entries in `paths`. An app that keeps its own page keeps those entries.
- `@shivaedev/http`: An operation that fails with `ApiClientError`, or with an error of `filterStatus` such as `RemoteHttpError`, no longer sends it to the browser, with its status and the start of the API's answer. A timeout, a lost connection, an open circuit breaker, 429 and 5xx are `ServiceUnavailable`, and a query asks again by itself. Everything else is an unexpected error on the Errors page. Run `generate`, and delete the `failures` entries for these errors on your screens. You can also delete a `mapError` or `catchTag` in an operation that only turned `ApiClientError` into `ServiceUnavailable`, unless its message tells the person something that the app's one text does not. One that does something else keeps working.

## 0.97.0 - 2026-12-25

### Changed

- Update `@shivaedev/admin` from 0.50.7 to 0.50.8.
- Update `@shivaedev/email` from 0.17.8 to 0.17.9.
- Update `@shivaedev/feedback` from 0.2.8 to 0.2.9.
- Update `@shivaedev/jobs` from 0.63.0 to 0.63.1.
- Update `@shivaedev/mcp` from 0.23.1 to 0.23.2.
- Update `@shivaedev/native` from 0.18.5 to 0.18.6.
- Update `@shivaedev/photos` from 0.1.6 to 0.1.7.
- Update `@shivaedev/push` from 0.4.5 to 0.4.6.
- Update `@shivaedev/react` from 0.96.0 to 0.97.0.
- Update `@shivaedev/server` from 0.76.3 to 0.76.4.
- Update `@shivaedev/webhooks` from 0.17.11 to 0.17.12.

### Breaking

- `@shivaedev/react`: The type `EditorOptions` no longer holds `query`, so it loses the type parameters of the query's row and its error: write `EditorOptions<Fields, Saved, Services>`. Calls of `useEditor` stay as they are.

## 0.96.1 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.6 to 0.50.7.
- Update `@shivaedev/email` from 0.17.7 to 0.17.8.
- Update `@shivaedev/feedback` from 0.2.7 to 0.2.8.
- Update `@shivaedev/form` from 0.28.0 to 0.29.0.
- Update `@shivaedev/identity` from 0.72.2 to 0.72.3.
- Update `@shivaedev/mcp` from 0.23.0 to 0.23.1.
- Update `@shivaedev/native` from 0.18.4 to 0.18.5.
- Update `@shivaedev/photos` from 0.1.5 to 0.1.6.
- Update `@shivaedev/push` from 0.4.4 to 0.4.5.
- Update `@shivaedev/react` from 0.95.0 to 0.96.0.
- Update `@shivaedev/server` from 0.76.2 to 0.76.3.

## 0.96.0 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.5 to 0.50.6.
- Update `@shivaedev/email` from 0.17.6 to 0.17.7.
- Update `@shivaedev/feedback` from 0.2.6 to 0.2.7.
- Update `@shivaedev/identity` from 0.72.1 to 0.72.2.
- Update `@shivaedev/mcp` from 0.22.4 to 0.23.0.
- Update `@shivaedev/native` from 0.18.3 to 0.18.4.
- Update `@shivaedev/photos` from 0.1.4 to 0.1.5.
- Update `@shivaedev/push` from 0.4.3 to 0.4.4.
- Update `@shivaedev/react` from 0.94.1 to 0.95.0.
- Update `@shivaedev/server` from 0.76.1 to 0.76.2.
- Update `@shivaedev/site` from 0.2.0 to 0.3.0.

### Breaking

- `@shivaedev/site`: `AppFrame` and its styles are gone. An app uses the window of a computer itself: put its menu at the left and its content beside it with the `computer:` classes, or `useComputer()`, of `@shivaedev/react`. Then remove `<AppFrame />` and what kept clear of it.

## 0.95.1 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.50.4 to 0.50.5.
- Update `@shivaedev/email` from 0.17.5 to 0.17.6.
- Update `@shivaedev/feedback` from 0.2.5 to 0.2.6.
- Update `@shivaedev/identity` from 0.72.0 to 0.72.1.
- Update `@shivaedev/mcp` from 0.22.3 to 0.22.4.
- Update `@shivaedev/native` from 0.18.2 to 0.18.3.
- Update `@shivaedev/photos` from 0.1.3 to 0.1.4.
- Update `@shivaedev/push` from 0.4.2 to 0.4.3.
- Update `@shivaedev/react` from 0.94.0 to 0.94.1.
- Update `@shivaedev/server` from 0.76.0 to 0.76.1.

## 0.95.0 - 2026-12-24

### Breaking

- `@shivaedev/reconciler` is removed and gets no more releases: use a stream of passes with Effect's `Reactivity.stream` instead.
- `@shivaedev/identity`: Remove `localOwner`, `machineTokens` and `machineTokenMigration`, the sign-in for an app that one person runs on their own computer; an app that needs them stays on the last version or carries the code itself.
- `@shivaedev/local-postgres`: Remove `appPostgres`, `migrateAppPostgres`, `prepareAppPostgresData`, `hostPostgresBinaries` and their errors, the PostgreSQL that an installed app brings along; an app that needs it stays on the last version or carries the code itself.
- `@shivaedev/server`: Remove `config.socketPath` of `appHost`, which served an app on a Unix socket; an app that needs it stays on the last version or carries the code itself, and every other app listens on its port as before.
- `@shivaedev/identity`: An app that registers `accountPreferencesStore` needs one more table, also when nobody changes a time zone, because every read of the preferences asks for the past zones. Add a migration with the next free number that runs `pastZonesMigration` from `@shivaedev/identity/server/pastZonesMigration.ts`, such as `0008_past_zones.ts` with `export { pastZonesMigration as default } from "@shivaedev/identity/server/pastZonesMigration.ts";`. Existing rows and days stay as they are. An app without account preferences changes nothing.

## 0.94.0 - 2026-12-24

### Breaking

- The `pg-boss` peer moves from 12.42.1 to 12.42.2. Install `pg-boss@12.42.2`.
- `@shivaedev/jobs`: The `pg-boss` peer moves from 12.42.1 to 12.42.2. Install `pg-boss@12.42.2`. Its schema stays at version 49, so no migration runs.

## 0.93.0 - 2026-12-24

### Changed

- Update `@shivaedev/access` from 0.10.1 to 0.10.2.
- Update `@shivaedev/admin` from 0.50.1 to 0.50.2.
- Update `@shivaedev/calendar` from 0.2.1 to 0.2.2.
- Update `@shivaedev/contract` from 0.79.0 to 0.79.1.
- Update `@shivaedev/discord` from 0.11.2 to 0.11.3.
- Update `@shivaedev/email` from 0.17.2 to 0.17.3.
- Update `@shivaedev/errors` from 0.25.0 to 0.25.1.
- Update `@shivaedev/feedback` from 0.2.2 to 0.2.3.
- Update `@shivaedev/form` from 0.27.1 to 0.28.0.
- Update `@shivaedev/github` from 0.32.2 to 0.32.3.
- Update `@shivaedev/http` from 0.22.1 to 0.22.2.
- Update `@shivaedev/identity` from 0.71.1 to 0.71.2.
- Update `@shivaedev/jobs` from 0.62.8 to 0.62.9.
- Update `@shivaedev/mcp` from 0.22.0 to 0.22.1.
- Update `@shivaedev/native` from 0.17.0 to 0.18.0.
- Update `@shivaedev/photos` from 0.1.0 to 0.1.1.
- Update `@shivaedev/push` from 0.3.0 to 0.4.0.
- Update `@shivaedev/rate-limit` from 0.11.1 to 0.11.2.
- Update `@shivaedev/react` from 0.93.0 to 0.93.1.
- Update `@shivaedev/server` from 0.75.1 to 0.75.2.
- Update `@shivaedev/sql` from 0.72.0 to 0.72.1.
- Update `@shivaedev/webhooks` from 0.17.9 to 0.17.10.

### Breaking

- `@shivaedev/form`: `useDirty` is gone. Write `useAtomValue(form.dirty)` with `useAtomValue` from `@effect/atom-react`.
- `@shivaedev/form`: `emptyAsNull` is gone. An app that uses it copies the function into its own code:

  ```ts
  export function emptyAsNull<TSchema extends Schema.Constraint & Schema.Top>(inner: TSchema) {
  	return Schema.Union([Schema.Literal(""), inner]).pipe(
  		Schema.decodeTo(Schema.NullOr(Schema.toType(inner)), {
  			decode: SchemaGetter.transform((value) => (value === "" ? null : value)),
  			encode: SchemaGetter.transform((value) => (value === null ? "" : value)),
  		}),
  	);
  }
  ```
- `@shivaedev/push`: `Push.send` no longer fails with `PushTooLarge`, and `@shivaedev/push/server/PushTooLarge.ts` is gone. A text that is too long arrives shortened with "…". Remove what handled the failure, such as `failures: { PushTooLarge: "message" }` in a screen.
- `@shivaedev/form`: A field no longer shows a message because somebody left it. It shows one once they have changed it or pressed the button. `onBlur` is gone from `useField` and `useFieldAt`, and `blur` from the form. Delete every `onBlur={field.onBlur}` and the `onBlur` in the props of your own fields; the typecheck names them.

## 0.92.0 - 2026-12-24

### Added

- Bring `@shivaedev/photos`, which keeps the photos of an app's people.

### Breaking

- `@shivaedev/contract`: `adapters/sendErrorReport.ts` moved to `sendErrorReport.ts`, and `reportCredential` from `reportCredential.ts` is now `hostCredential` from `hostCredential.ts`. Change the imports.
- `@shivaedev/push`: `definePush` returns `registration` in place of `producerLayer`, `workerLayer` and `worker`. Export it `satisfies AppModule` from any source file, and delete push from your own module's `services` and `workers`, together with your `pushTransportLayer()`. A story puts the `layer` of `pushPhones()` into the app's `replacements`.
- `@shivaedev/push`: `pushMigration` is gone, because `registration` makes the tables. In a migration that has run, replace the import with the statements it ran, which are the two `create table` and two `create index` of `pushTables` without `if not exists`. Delete a migration that has not run anywhere.

## 0.91.0 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.49.0 to 0.50.0.
- Update `@shivaedev/contract` from 0.77.1 to 0.78.0.
- Update `@shivaedev/email` from 0.17.0 to 0.17.1.
- Update `@shivaedev/feedback` from 0.2.0 to 0.2.1.
- Update `@shivaedev/identity` from 0.70.0 to 0.71.0.
- Update `@shivaedev/mcp` from 0.21.0 to 0.21.1.
- Update `@shivaedev/native` from 0.15.14 to 0.16.0.
- Update `@shivaedev/react` from 0.91.0 to 0.92.0.
- Update `@shivaedev/server` from 0.74.0 to 0.75.0.

### Breaking

- `@shivaedev/native`: A story that provides `PhonePlugins` itself gives its `app` a `getInfo`, and `UpdatePlugins` has no `app` any more. `installedPhone` and `fakePhone` do this for you.
- `@shivaedev/identity`: Better Auth's `/link-social` needs a confirmed address and the password. An account without one needs a sign-in from the last day. Use `addSignIn` of the account client, which takes the password.
- `@shivaedev/identity`: An `AccountDeletion` of your own gets `{ email, password }` in `delete`, where only one of the two is set, in place of the password.
- `@shivaedev/identity`: A `SessionProvider` of your own sets `recentSignIn: true` on the user of a new session. Without it, somebody who has no password cannot delete their account.
- `@shivaedev/identity`: A `SessionPolicy` of your own that names `authTables` also needs `account.idToken`.

## 0.90.0 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.48.0 to 0.49.0.
- Update `@shivaedev/calendar` from 0.1.1 to 0.2.0.
- Update `@shivaedev/email` from 0.16.4 to 0.17.0.
- Update `@shivaedev/feedback` from 0.1.3 to 0.2.0.
- Update `@shivaedev/identity` from 0.69.0 to 0.70.0.
- Update `@shivaedev/jobs` from 0.62.6 to 0.62.7.
- Update `@shivaedev/mcp` from 0.20.6 to 0.21.0.
- Update `@shivaedev/native` from 0.15.13 to 0.15.14.
- Update `@shivaedev/push` from 0.2.9 to 0.2.10.
- Update `@shivaedev/react` from 0.90.1 to 0.91.0.
- Update `@shivaedev/server` from 0.73.0 to 0.74.0.
- Update `@shivaedev/sql` from 0.70.1 to 0.71.0.
- Update `@shivaedev/webhooks` from 0.17.7 to 0.17.8.

### Breaking

- `@shivaedev/identity`: `accountData(auth).exportAccount` is gone. Place `DataSection` and delete your own export, or open the address that `copyLink` answers.
- `@shivaedev/identity`: A `SessionPolicy` of your own that names `authTables` also needs `account`, `verification` and `user.emailVerified`.
- `@shivaedev/react`: `useAction` has no `concurrent` option any more, because every press now runs to its answer. Delete `concurrent: true`. Where a second press must not count, or must not overtake the first, such as a control that saves its whole state at each change, disable the control while the action is `pending`.
- `@shivaedev/calendar`: `CalendarUnavailable`, `CalendarAccessLost` and `CalendarNotConnected` moved from `@shivaedev/calendar/server/failures.ts` to `@shivaedev/calendar/failures.ts`. Change the import. An operation may now fail with them: until now the web build stopped, because the browser's contract reached a `server/` folder. A catch that turned them into another failure only for that reason can go.
- `@shivaedev/email`: The function given to `defineEmailQueue` returns a letter instead of a finished email: `to`, `subject`, `lines`, `action` with a `label` and a `path`, and optionally `footer` and `replyTo`. Delete your sender, your full links, your escaping and both the text and the HTML version.
- `@shivaedev/email`: `defineEmailQueue` returns `registration` in place of `producerLayer`, `workerLayer` and `worker`. Export it `satisfies AppModule` from any source file and delete the queue from your module's `queues`, `services` and `workers`. A service of your module that needs the queue's `Jobs` when it is built takes `registration.services`.
- `@shivaedev/email`: A deployed worker with `mailerLayer()` needs `PUBLIC_URL`, as the web server does, and does not start without it.
- `@shivaedev/email`: `mailerLayer` takes your app's look: `mailerLayer({ name, icon, light, dark })`, with the path of a PNG icon and six colours for light and for dark. A new app keeps them in `src/server/mailLook.ts`.
- `@shivaedev/email`: `authEmailQueue` no longer takes a `layout`, and `AuthEmailLayout` and `AuthEmailLayoutParts` are gone. Delete your HTML frame and put its name and colours in the look.
- `@shivaedev/react`: Text in a form of `useCreate` or `useEditor` goes when the person leaves the form without saving: they close its sheet, open another page or another record. Until now it came back when they opened the form again, and one press on Save could store what they had given up. Text still survives a reload, a closed tab, a crashed page and a refused save.
  - Delete what the app wrote for this, such as a hook that calls `revert` when a sheet closes, and `revert` on a Cancel button that also takes the form off the screen. A form that stays on the page while its dialog is closed still needs its `revert`, or moves into the dialog.
  - Add `keepText: true` to the forms that should wait for their writer, such as a message, a note or an editor on a page of its own. Go through them before you update, because without it a click on another page now discards what was typed there.
- `@shivaedev/react`: A visitor who opens a route with `invitation: true` goes to `/sign-up` instead of `/sign-in`, if the app has that route. Let `/sign-up` keep `returnTo` in its search, as `/sign-in` does. A component of a page for visitors now also renders in the build, and so does its `validateSearch`: read `window` only in an effect or an event, and give `returnPath` `hostOrigin()` as its page.
- `@shivaedev/server`: Needs pages from this version of `@shivaedev/build`. Build the app again when you update.

## 0.89.0 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.47.1 to 0.48.0.
- Update `@shivaedev/contract` from 0.77.0 to 0.77.1.
- Update `@shivaedev/email` from 0.16.3 to 0.16.4.
- Update `@shivaedev/feedback` from 0.1.2 to 0.1.3.
- Update `@shivaedev/identity` from 0.68.0 to 0.69.0.
- Update `@shivaedev/mcp` from 0.20.5 to 0.20.6.
- Update `@shivaedev/native` from 0.15.12 to 0.15.13.
- Update `@shivaedev/react` from 0.90.0 to 0.90.1.
- Update `@shivaedev/server` from 0.72.1 to 0.73.0.

### Breaking

- `@shivaedev/identity`: An own implementation of `UserDirectory` needs `accountHolders(ids)`, which answers which of the ids belong to people who are not guests, and one of `UserProvisioning` needs `createGuest(name)`.

## 0.88.1 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.47.0 to 0.47.1.
- Update `@shivaedev/feedback` from 0.1.1 to 0.1.2.
- Update `@shivaedev/mcp` from 0.20.4 to 0.20.5.
- Update `@shivaedev/native` from 0.15.11 to 0.15.12.
- Update `@shivaedev/react` from 0.89.1 to 0.90.0.
- Update `@shivaedev/server` from 0.72.0 to 0.72.1.

## 0.88.0 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.46.0 to 0.47.0.
- Update `@shivaedev/email` from 0.16.2 to 0.16.3.
- Update `@shivaedev/feedback` from 0.1.0 to 0.1.1.
- Update `@shivaedev/identity` from 0.67.1 to 0.68.0.
- Update `@shivaedev/mcp` from 0.20.3 to 0.20.4.
- Update `@shivaedev/native` from 0.15.10 to 0.15.11.
- Update `@shivaedev/react` from 0.89.0 to 0.89.1.
- Update `@shivaedev/server` from 0.71.0 to 0.72.0.

### Breaking

- `@shivaedev/admin`: `adminApp` takes only `screens`. The admin area now brings its own frame with the menu, the title and a way back to the app, on a phone and on a wide screen, in the colours of the app's theme. Take `shell` out of the call and delete your `client/admin/Shell.tsx`. `AdminShellProps` is gone. If your shell held `RoleNamesContext`, put it around your app in the app's own shell.
- `@shivaedev/admin`: `client/JobsMetrics.ts` and `client/UserCell.ts` are gone. Use `client/Figures.ts` for a row of numbers and `client/AdminTable.ts` for a table.
- `@shivaedev/admin`: The pages now use the colors `--primary`, `--primary-foreground` and `--destructive` as well. If your `:root` has no value for one of them, `vite build` stops and names it.
- `@shivaedev/admin`: The Users page is called People, and choosing a role and deleting an account moved from the list to the person's page. The address stays. If you show the list your way, `UsersPage` now has a `detail` screen too: pass `{ component, detail: { component } }` to `adminScreen`. `UsersList` no longer holds `canChangeRoles`, `canDeleteUsers`, `roles` and `viewerId`; the new query `person` answers what the viewer may do.
- `@shivaedev/identity`: An own implementation of `UserDirectory` needs the two new methods.
- `@shivaedev/admin`: An app whose own permission is named `usage.read` replaces it with `ReadUsage`.

## 0.87.0 - 2026-12-24

### Changed

- Update `@shivaedev/access` from 0.10.0 to 0.10.1.
- Update `@shivaedev/admin` from 0.45.0 to 0.46.0.
- Update `@shivaedev/calendar` from 0.1.0 to 0.1.1.
- Update `@shivaedev/contract` from 0.76.0 to 0.77.0.
- Update `@shivaedev/discord` from 0.11.1 to 0.11.2.
- Update `@shivaedev/email` from 0.16.1 to 0.16.2.
- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.
- Update `@shivaedev/feedback` from 0.0.0 to 0.1.0.
- Update `@shivaedev/form` from 0.27.0 to 0.27.1.
- Update `@shivaedev/github` from 0.32.1 to 0.32.2.
- Update `@shivaedev/http` from 0.22.0 to 0.22.1.
- Update `@shivaedev/identity` from 0.67.0 to 0.67.1.
- Update `@shivaedev/jobs` from 0.62.5 to 0.62.6.
- Update `@shivaedev/mcp` from 0.20.2 to 0.20.3.
- Update `@shivaedev/native` from 0.15.9 to 0.15.10.
- Update `@shivaedev/push` from 0.2.8 to 0.2.9.
- Update `@shivaedev/rate-limit` from 0.11.0 to 0.11.1.
- Update `@shivaedev/react` from 0.88.1 to 0.89.0.
- Update `@shivaedev/server` from 0.70.0 to 0.71.0.
- Update `@shivaedev/sql` from 0.70.0 to 0.70.1.
- Update `@shivaedev/webhooks` from 0.17.6 to 0.17.7.

### Breaking

- `@shivaedev/react`: Remove `image` from `prerenderPages`. Delete it, and each page gets a picture of its own; for a picture you already have, give the route an `og:image` with its whole address.

## 0.86.1 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.44.1 to 0.45.0.
- Update `@shivaedev/calendar` from 0.0.0 to 0.1.0.
- Update `@shivaedev/server` from 0.69.0 to 0.70.0.
- Update `@shivaedev/webhooks` from 0.17.5 to 0.17.6.

## 0.86.0 - 2026-12-24

### Changed

- Update `@shivaedev/admin` from 0.44.0 to 0.44.1.
- Update `@shivaedev/email` from 0.16.0 to 0.16.1.
- Update `@shivaedev/identity` from 0.66.0 to 0.67.0.
- Update `@shivaedev/mcp` from 0.20.1 to 0.20.2.
- Update `@shivaedev/native` from 0.15.8 to 0.15.9.
- Update `@shivaedev/react` from 0.88.0 to 0.88.1.
- Update `@shivaedev/server` from 0.68.0 to 0.69.0.
- Update `@shivaedev/site` from 0.1.0 to 0.2.0.

### Breaking

- `@shivaedev/site`: `Opening` no longer takes `text`. Remove it and let the title and the picture say it.
- `@shivaedev/site`: `Points`, `Point` and `Closing` are gone. Show each point as a `Scene`, and write a last call to action as an element of your own.
- `@shivaedev/server`: `requestServices` is gone from modules and from `appHost`. Move the work of such a service into the operation that called it, and yield the caller there: `*run() { return yield* (yield* Visit).read(); }` becomes `*run() { const { id } = yield* SessionUser; … }`. What several operations share is an `Effect.fn` beside them, which yields the caller too.
- `@shivaedev/identity`: `signIn` of `accountClient` takes no `callbackURL`. Better Auth reloaded the page to go there, and on a phone that could lose the new session before it was stored. Delete the `callbackURL` of your sign-in form and pass `useSessionRecheck()` as its `onSuccess`; the app then goes on to the page the person came for.

## 0.85.2 - 2026-12-23

### Changed

- Update `@shivaedev/site` from 0.0.0 to 0.1.0.

## 0.85.1 - 2026-12-23

### Changed

- Update `@shivaedev/mcp` from 0.20.0 to 0.20.1.

## 0.85.0 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.43.0 to 0.44.0.
- Update `@shivaedev/email` from 0.15.4 to 0.16.0.
- Update `@shivaedev/identity` from 0.65.0 to 0.66.0.
- Update `@shivaedev/jobs` from 0.62.4 to 0.62.5.
- Update `@shivaedev/mcp` from 0.19.6 to 0.20.0.
- Update `@shivaedev/native` from 0.15.7 to 0.15.8.
- Update `@shivaedev/push` from 0.2.7 to 0.2.8.
- Update `@shivaedev/react` from 0.87.0 to 0.88.0.
- Update `@shivaedev/server` from 0.67.4 to 0.68.0.
- Update `@shivaedev/sql` from 0.69.0 to 0.70.0.
- Update `@shivaedev/webhooks` from 0.17.4 to 0.17.5.

### Breaking

- `@shivaedev/sql`: `advisoryXactLock` outside a transaction ends with a defect that says to run it inside `transact()`, and the error `AdvisoryLockOutsideTransaction` is gone. Before, a command that took the lock did not pass `pnpm generate`. Delete a `catchTag("AdvisoryLockOutsideTransaction", …)` around it.
- `@shivaedev/mcp`: `mcpProvider` takes only `resource` and `schema`. Delete `loginPage`, `consentPage`, `scopes`, `allowDynamicClientRegistration` and `allowUnauthenticatedClientRegistration`; they are fixed now, with the sign-in page at `/sign-in` and the question at `/consent`. Delete your own consent page with `answerConsent.ts`, and `oauthProviderClient()` in your auth client, and add `consentPage({ app: "Notes" })` to your client modules.
- `@shivaedev/mcp`: Import `mcpProvider` and `betterAuthMcp` from `@shivaedev/mcp/server/adapters/betterAuth.ts` instead of `@shivaedev/mcp/adapters/betterAuth.ts`, and `mcpRoutes` and the type `Audience` from `@shivaedev/mcp/server/routes.ts` instead of `@shivaedev/mcp/routes.ts`. `audienceTools.ts` moved to `@shivaedev/mcp/server/audienceTools.ts` too.
- `@shivaedev/identity`: `/api/auth/oauth2/public-client` answers 404. Delete a call of `client.oauth2.publicClient` and use `consentPage` of `@shivaedev/mcp`, which shows the program's name.
- `@shivaedev/react`: `SessionBoundary` is only a part of `SessionApp` now and takes what `SessionApp` gives it: `identify`, a plain function as `recheck` and a client of your own are gone, and so is the type `SessionBoundaryProps`. An app opens `SessionApp`. A test that rendered `SessionBoundary` renders `SessionApp` with its app, auth and session. `useSessionRecheck()` stays where it is.

## 0.84.0 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.42.1 to 0.43.0.
- Update `@shivaedev/contract` from 0.75.3 to 0.76.0.
- Update `@shivaedev/email` from 0.15.3 to 0.15.4.
- Update `@shivaedev/identity` from 0.64.3 to 0.65.0.
- Update `@shivaedev/jobs` from 0.62.3 to 0.62.4.
- Update `@shivaedev/mcp` from 0.19.5 to 0.19.6.
- Update `@shivaedev/native` from 0.15.6 to 0.15.7.
- Update `@shivaedev/push` from 0.2.6 to 0.2.7.
- Update `@shivaedev/react` from 0.86.3 to 0.87.0.
- Update `@shivaedev/server` from 0.67.3 to 0.67.4.
- Update `@shivaedev/sql` from 0.68.3 to 0.69.0.
- Update `@shivaedev/webhooks` from 0.17.3 to 0.17.4.

### Breaking

- `@shivaedev/sql`: `readSql` takes the schema of one row first and gives back decoded rows, so it can also fail with a `SchemaError`. The form without a schema is gone. It is now the way to read rows with SQL of your own, also in place of `SqlSchema.findAll`, `findOne` and `findOneOption`. It takes the `SqlClient` itself: a read through a client `withoutTransforms()` provides that client, as in ``readSql(Row)`…`.pipe(Effect.provideService(SqlClient.SqlClient, sql))``.
  - Before: ``const rows = yield* Schema.decodeUnknownEffect(Schema.Array(Row))(yield* readSql`select …`)``
  - After: ``const rows = yield* readSql(Row)`select …` ``
  - Before: ``const rows = yield* SqlSchema.findAll({ execute: () => sql`select …`, Request: Schema.Void, Result: Row })(undefined)``
  - After: ``const rows = yield* readSql(Row)`select …` ``
- `@shivaedev/react`: `auth` is gone from the route context. A component asks for it instead of taking it as a prop:

  ```tsx
  // before
  component: () => <ForgotPassword auth={root.useRouteContext().auth} />
  // after
  component: ForgotPassword
  // in ForgotPassword
  const request = useCreate(useAuth().requestPasswordReset, { initialValues: { email: "" } });
  ```
- `@shivaedev/react`: `sessionRouter` takes no `auth` any more. A screen that calls `useAuth()` needs `SessionApp` around it.
- `@shivaedev/react`: `useSignOut()` takes nothing. It signs out with the `auth` that your app gives to `SessionApp`:

  ```tsx
  // before
  const signOut = useSignOut(auth.signOut);
  // after
  const signOut = useSignOut();
  ```
- `@shivaedev/react`: a component asks for its client instead of taking it as a prop:

  ```tsx
  // before
  function NoteList({ client }: { readonly client: ContractClient<typeof Notes> }) {
  	const notes = useQuery(client.list.query());

  // after
  function NoteList() {
  	const notes = useQuery(useClient(Notes).list.query());
  ```

  `clientModule` still hands its clients to loaders and `warm`. Replace `forSubject(client, id)` in a component with `<ActingFor subject={id}>` around it. The object that a `ConnectionProvider` gets needs `clientFor`, which every client from `makeClient` and `clientApp` has.
- `@shivaedev/admin`: `UsersView` and `JobsView` take no `api` and get their client themselves. Render them inside the app without props; `UsersViewProps`, `JobsViewProps` and `JobsViewClient` are gone, and `AdminJob` comes from `@shivaedev/admin/client/AdminJob.ts`.
- `@shivaedev/contract`: a `SubjectDeclaration` that you write by hand says with `delegated` whether its caller may name another account. `selfSubject` and `delegatedSubject` from `@shivaedev/identity` say it already.

## 0.83.3 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.42.0 to 0.42.1.
- Update `@shivaedev/contract` from 0.75.2 to 0.75.3.
- Update `@shivaedev/discord` from 0.11.0 to 0.11.1.
- Update `@shivaedev/email` from 0.15.2 to 0.15.3.
- Update `@shivaedev/github` from 0.32.0 to 0.32.1.
- Update `@shivaedev/identity` from 0.64.2 to 0.64.3.
- Update `@shivaedev/jobs` from 0.62.2 to 0.62.3.
- Update `@shivaedev/mcp` from 0.19.4 to 0.19.5.
- Update `@shivaedev/native` from 0.15.5 to 0.15.6.
- Update `@shivaedev/push` from 0.2.5 to 0.2.6.
- Update `@shivaedev/react` from 0.86.2 to 0.86.3.
- Update `@shivaedev/server` from 0.67.2 to 0.67.3.
- Update `@shivaedev/service` from 0.10.2 to 0.11.0.
- Update `@shivaedev/sql` from 0.68.2 to 0.68.3.
- Update `@shivaedev/webhooks` from 0.17.2 to 0.17.3.

## 0.83.2 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.41.3 to 0.42.0.
- Update `@shivaedev/changes` from 0.18.0 to 0.18.1.
- Update `@shivaedev/contract` from 0.75.1 to 0.75.2.
- Update `@shivaedev/email` from 0.15.1 to 0.15.2.
- Update `@shivaedev/identity` from 0.64.1 to 0.64.2.
- Update `@shivaedev/jobs` from 0.62.1 to 0.62.2.
- Update `@shivaedev/mcp` from 0.19.3 to 0.19.4.
- Update `@shivaedev/native` from 0.15.4 to 0.15.5.
- Update `@shivaedev/push` from 0.2.4 to 0.2.5.
- Update `@shivaedev/react` from 0.86.1 to 0.86.2.
- Update `@shivaedev/reconciler` from 0.4.6 to 0.4.7.
- Update `@shivaedev/server` from 0.67.1 to 0.67.2.
- Update `@shivaedev/sql` from 0.68.1 to 0.68.2.
- Update `@shivaedev/webhooks` from 0.17.1 to 0.17.2.

## 0.83.1 - 2026-12-23

### Changed

- Update `@shivaedev/native` from 0.15.3 to 0.15.4.

## 0.83.0 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.41.2 to 0.41.3.
- Update `@shivaedev/changes` from 0.17.0 to 0.18.0.
- Update `@shivaedev/contract` from 0.75.0 to 0.75.1.
- Update `@shivaedev/email` from 0.15.0 to 0.15.1.
- Update `@shivaedev/identity` from 0.64.0 to 0.64.1.
- Update `@shivaedev/jobs` from 0.62.0 to 0.62.1.
- Update `@shivaedev/mcp` from 0.19.2 to 0.19.3.
- Update `@shivaedev/native` from 0.15.2 to 0.15.3.
- Update `@shivaedev/push` from 0.2.3 to 0.2.4.
- Update `@shivaedev/react` from 0.86.0 to 0.86.1.
- Update `@shivaedev/reconciler` from 0.4.5 to 0.4.6.
- Update `@shivaedev/server` from 0.67.0 to 0.67.1.
- Update `@shivaedev/sql` from 0.68.0 to 0.68.1.
- Update `@shivaedev/webhooks` from 0.17.0 to 0.17.1.

### Breaking

- `@shivaedev/changes`: `collectionInvalidationKeys` is gone, because a list key now refreshes every query on its table, also those on one row or one bucket. Write `notes.list` in place of `...collectionInvalidationKeys("notes")`.

## 0.82.0 - 2026-12-23

### Changed

- Update `@shivaedev/access` from 0.9.0 to 0.10.0.
- Update `@shivaedev/admin` from 0.41.1 to 0.41.2.
- Update `@shivaedev/changes` from 0.16.0 to 0.17.0.
- Update `@shivaedev/contract` from 0.74.0 to 0.75.0.
- Update `@shivaedev/email` from 0.14.1 to 0.15.0.
- Update `@shivaedev/environment` from 0.3.0 to 0.4.0.
- Update `@shivaedev/form` from 0.26.0 to 0.27.0.
- Update `@shivaedev/identity` from 0.63.1 to 0.64.0.
- Update `@shivaedev/jobs` from 0.61.0 to 0.62.0.
- Update `@shivaedev/mcp` from 0.19.1 to 0.19.2.
- Update `@shivaedev/native` from 0.15.1 to 0.15.2.
- Update `@shivaedev/push` from 0.2.2 to 0.2.3.
- Update `@shivaedev/react` from 0.85.1 to 0.86.0.
- Update `@shivaedev/reconciler` from 0.4.4 to 0.4.5.
- Update `@shivaedev/server` from 0.66.1 to 0.67.0.
- Update `@shivaedev/sql` from 0.67.0 to 0.68.0.
- Update `@shivaedev/webhooks` from 0.16.2 to 0.17.0.

### Breaking

- `@shivaedev/server`: the web server deletes accounts by itself, with the sign-in that `web.ts` mounts, so it knows the tables of every plugin that runs. Delete `services: accountDeletion(auth)` from your registration and the import from `@shivaedev/identity/server/better-auth/accountDeletion.ts`, which is gone. `{ module: Account }` is all that lets people delete their own account, and an app that only has the Users page needs no registration for it. A worker has no `AccountDeletion`.
- `@shivaedev/server`: an app that hands data over before an account goes names the service in the registration: `services: accountDeletion(auth, { handOver: HouseholdHandOver }).pipe(Layer.provide(HouseholdHandOver.layer))` becomes `accountHandOver: HouseholdHandOver, services: HouseholdHandOver.layer`. Several registrations can each name one, and all of them run in the deletion's transaction.
- `@shivaedev/server`: `web` returns the sessions themselves: `sessions: Layer.succeed(SessionPolicy, mounted.sessions)` becomes `sessions: mounted.sessions`. An app that builds its sessions without `betterAuthMount` and lets people delete accounts gives them an `accountDeletion` Layer.
- `@shivaedev/access`: `RoleSet` has `holders` too. Every set that `roleSet` makes has it.
- `@shivaedev/identity`: `accountDeletion` is gone, because the sessions that `betterAuthMount` returns bring the deletion with them. A server without `webHost` takes the Layer from `mounted.sessions.accountDeletion`.
- `@shivaedev/react`: Every app now keeps two things in the browser of a signed-in person, so that the next visit opens at once: who they are (id, name, email address, permissions and when the session ends, never the login itself), and the last 100 answers they saw. Anybody who uses the same browser profile can read them. Signing out removes both; a sign-out on another device removes them once the app is online here again. Delete the lines that turned this on: `persist` from `SessionApp` and `SessionBoundary`, `remember` from `authSession`, your `deviceStorage` Layer, and the `session.signOut(…)` around the sign-out request, which leaves `Atom.fn<void>()(() => account.signOut.run({}))`. An app with a `SessionBoundary` of its own passes it `signOut`.
- `@shivaedev/react`: The session of `authSession` has the user's `id`, `name`, `email`, `emailVerified` and `permissions`, and the session's `id` and `expiresAt`. Read any other field with a query. A test that makes a session by hand gives these fields. A test that wants a storage of its own puts a Layer into the atom `deviceStorage` of `@shivaedev/react/client/deviceStorage.ts`. Drafts always stay in the browser.
- `@shivaedev/identity`: `SessionMemory` uses the browser when nothing else is given, and `browserSessionMemory` is no Layer any more. Delete `Effect.provide(browserSessionMemory)` around `recallSession`, `rememberSession` and `forgetSession`. `forgetSession` also removes the stored answers.
- `@shivaedev/contract`: `QueryStorageProvider` uses the browser when nothing else is given, and `browserQueryStorage` is no Layer any more. Delete the line that provides it.
- `@shivaedev/email`: `defineEmailQueue` takes no `label`, which already did nothing. Delete it.
- `@shivaedev/server`: **an app that keeps its jobs in its own PostgreSQL schema moves the name to `jobs.schema` in its description, or the jobs that wait at the moment of the update stay behind in the old tables.** Delete `pgBossSchema()` from your registration. The description brings pg-boss's connection and tables itself:

  ```ts
  // before
  jobs: { client: pgBossLayer({ max: 4, schema: "club_jobs" }), runIn: "worker" },
  // after
  jobs: { maxConnections: 4, runIn: "worker", schema: "club_jobs" },
  ```

  An app without its own schema name writes only `jobs: { runIn: "worker" }`. The jobs use `DATABASE_URL`, as the app does. A test that gave `client` its own `JobsClientFactory` puts that Layer in `replacements`.
- `@shivaedev/sql`: `migratePostgres`, `assertPostgresMigrations` and `pendingPostgresMigrations` take no `release` any more, and `postgresRelease.ts` and `makeWorkerRelease.ts` are gone. Delete the option. `release` in the `migrations` of the app host and the worker host stays as it is. A program that calls `coordinateWorkerRelease` without that host adds `workerTable()` from `@shivaedev/sql/workerTable.ts` to the `components` of its `migratePostgres`.
- `@shivaedev/sql`: `changes` from `@shivaedev/sql/changes.ts` is gone. `invalidateOnCommit` from `@shivaedev/sql/transact.ts` does the same, and takes the keys as one list.
  - Before: `yield* changes({ notes: [notes.item(id)], lists: [lists.item(listId)] }).record()`
  - After: `yield* invalidateOnCommit([notes.item(id), lists.item(listId)])`
  - Before: `yield* changes({ notes: [notes.item(id)] }).record({ publication: "local" })`
  - After: `yield* invalidateOnCommit([notes.item(id)], { publication: "local" })`
- `@shivaedev/server`: one file starts everything. Write `src/server/main.ts`:

  ```ts
  import { appCommands } from "@shivaedev/server/adapters/appCommands.ts";
  import { Owner } from "#roles/Owner.ts";

  appCommands({
  	admin: Owner.name,
  	app: () => import("#server/app.ts"),
  	seed: () => import("#server/seed.ts"),
  	web: () => import("#server/web.ts"),
  });
  ```

  Leave out `admin` or `seed` if your app has no such thing. Then replace these scripts, whose names stay the same:

  ```json
  "admin:create": "node src/server/main.ts admin",
  "db:seed": "node src/server/main.ts seed",
  "db:setup": "node src/server/main.ts setup",
  "dev": "shivaedev-build dev",
  "migrate": "node src/server/main.ts migrate",
  "start": "node src/server/main.ts start",
  "worker": "node src/server/main.ts worker",
  ```

  Delete `server.ts`, `worker.ts`, `migrate.ts`, `dev.ts`, `setup-database.ts`, `run-seed.ts`, `admin/create.ts`, `admin/run.ts` and `writeAuthMigration.ts` from `src/server`. The commands read `.env.local` themselves. `setupDatabases` now takes the arguments of the command.
- `@shivaedev/webhooks`: a `WebhookReceiptsSchema` that you provide around `webHost` and `migrateApp` no longer reaches the migration, so write `webhookReceipts({ schema })` in the registration that lists the table, and `Layer.succeed(WebhookReceiptsSchema, schema)` in its `services`. Nothing fails if you leave both out: the migration makes a new, empty `webhook_receipts` in the default schema, the route reads that one, and a delivery that the sender repeats runs its jobs a second time. With only one of the two, a new database answers every delivery with 503. An app without a schema of its own changes nothing.
- `@shivaedev/jobs`: `makePgBoss` takes no list of queue names. Replace `makePgBoss("app/MailJobs", [SendWelcome.name])` with `makePgBoss("app/MailJobs")`. `PgBossQueueNamesError` is gone.
- `@shivaedev/sql`: a `ChangeObserver` gets the list of published keys, and no event any more.
  - Before: `Effect.provideService(ChangeObserver, (event) => (event._tag === "Published" ? look(event.changes) : Effect.void))`
  - After: `Effect.provideService(ChangeObserver, (keys) => look(keys))`
  - An observer that ignores its argument, such as `() => refresh()`, still compiles, but it is called only when keys are published, and no longer when they are recorded or rolled back.
- `@shivaedev/changes`: the `Observer` of a channel changes in the same way, and the type `Observation` is gone. Nobody can observe recorded or rolled-back changes any more.
- `@shivaedev/changes`: `makeCapture` from `capture.ts` is gone. In a test, `expectPublished` from `@shivaedev/test-kits/sql/testing.ts` checks the published keys.
  - Before: `const capture = yield* makeCapture<unknown>(); yield* save.pipe(Effect.provide(capture.layer(ChangeObserver)));` and then a check of `yield* capture.attempted`
  - After: `yield* save.pipe(expectPublished(keys))`

## 0.81.1 - 2026-12-23

### Changed

- Update `@shivaedev/admin` from 0.41.0 to 0.41.1.
- Update `@shivaedev/email` from 0.14.0 to 0.14.1.
- Update `@shivaedev/identity` from 0.63.0 to 0.63.1.
- Update `@shivaedev/mcp` from 0.19.0 to 0.19.1.
- Update `@shivaedev/native` from 0.15.0 to 0.15.1.
- Update `@shivaedev/react` from 0.85.0 to 0.85.1.
- Update `@shivaedev/server` from 0.66.0 to 0.66.1.

## 0.81.0 - 2026-12-23

### Breaking

- `@shivaedev/events` is removed and gets no more releases: keep its last published version as a dependency of your own, or copy its code into your repository.
- `@shivaedev/types` is removed and gets no more releases: copy the type `Bivariant` into your repository.
- `@shivaedev/identity`: `changeEmail` from `@shivaedev/identity/client/changeEmail.ts` is gone. Call `accountClient(client).changeEmail`, with the password in `Redacted.make`. Its failure is a refusal with a `code`, not an `AuthFailure`.
- `@shivaedev/admin`: The admin menu is in the order of the pages' addresses, no longer in the order of the features, and `/admin` opens the first page of it that the person may see.
- `@shivaedev/admin`: `adminApp` takes `screens` in place of `modules`. Pass it `adminScreens` from `#generated/client/adminScreens.ts`, and export every `adminScreen(...)`.
- `@shivaedev/react`: `clientModule` takes no third argument, and `ModuleExtensions` is gone. Remove `{ admin: [...] }` from your client modules, and delete a client module that did nothing else.
- `@shivaedev/identity`: The limits on sign-in attempts are always on, and `AUTH_RATE_LIMIT_ENABLED` is gone. Delete the line from `.env.example` and from each deployment. A test kit that signs in more often than the limits allow sets `rateLimit: { customRules: { "/**": false } }` in the Better Auth options that it mounts.
- `@shivaedev/local-postgres`: `prepareDatabases`, `startPostgres` and `sql` are exported from `server/localPostgres.ts` and read `DOCKER_CONTEXT` and `DOCKER_HOST` themselves. Replace `localPostgres(yield* dockerEnvironment).prepareDatabases(urls)` with `prepareDatabases(urls)`. `localPostgres`, `dockerEnvironment` and `localSql` are gone.
- `@shivaedev/local-postgres`: Starting the server no longer raises `max_connections` of a container that an old release created with 100 connections, and `PostgresSettingError` and `ensureConnections` are gone. If yours still has 100 and runs out, run `ALTER SYSTEM SET max_connections = 500` in it and restart it.
- `@shivaedev/server`: `runDevelopment` moved to `@shivaedev/build/adapters/runDevelopment.ts`, and it prepares and migrates the databases itself. In `src/server/dev.ts`, change the import, delete `conditions` if you pass it, and add `setup: "src/server/setup-database.ts"` and `migrate: "src/server/migrate.ts"`. In `package.json`, let `dev` be only `node --env-file-if-exists=.env.local src/server/dev.ts`.
- `@shivaedev/sql`: An `update` or `updateVoid` of a whole row always sets a field such as `Model.DateTimeUpdateFromDate` to now, also when the row was read before and still holds its old time. The type no longer accepts such a field written out by hand. To store a time of your own, name the field: `books.update({ id, updatedAt }, { columns: ["updatedAt"] })`.
- `@shivaedev/sql`: **The compiler does not report this one:** an `upsert` or `upsertMany` whose `updateColumns` leaves such a field out used to keep the stored time, and now sets it to now. A field that is listed still takes the value of the row that comes in.
- `@shivaedev/jobs`: `jobs.deleteQueue` and `jobs.unschedule` are gone. List the old queue or schedule name under `retired` in `jobModule`, and the next worker to start removes it.
- `@shivaedev/jobs`: `jobs.refreshQueueStats` is gone. pg-boss refreshes the numbers of `inspection.health` by itself; use `inspection.counts` for exact ones.
- `@shivaedev/jobs`: a handler's second argument no longer has `deferralCount` and `remainingBudget`. Set `expireInSeconds` on the queue, and the attempt is interrupted at its end.
- `@shivaedev/jobs`: `inspection.deferred` is gone. `inspection.storedJobs` returns the waiting jobs with their `startAfter`.
- `@shivaedev/jobs`: `PgBossNotFoundError` has no `operation`, because only `runScheduleNow` raises it, and its `key` is always there.
- `@shivaedev/jobs`: the internal modules `server/lifecycle.ts`, `server/clientErrors.ts`, `server/acquireClient.ts` and the adapters behind the operations above are no longer importable. Provide `pgBossLayer`.
- `@shivaedev/sql`: The pool option `minConnections`, which no app set, and the modules `MigrationStartedAt.ts` and `postgresRelease` of `postgresRelease.ts` are gone. `migratePostgres` with `release` still records the release.
- `@shivaedev/contract`: `keyScope: "session"` is gone from `contract`, `defineModule` and `clientContract`, and `registry` from the options of `makeClient`. Delete both, also where a test gives `makeClient` its `registry`. `SessionBoundary` gives each session a registry of its own, so results never cross accounts.
- `@shivaedev/react`: `ClientAppOptions` is gone. Use `ClientOptions` from `@shivaedev/contract/ClientOptions.ts`.
- `@shivaedev/sql`: `postgresLayer`, and with it `appDatabase` and `appHost`, no longer provides the `PgPool` service. For a connection of your own, take `reserve` from `SqlClient`; for the use of the pool, read `poolStats` of `PgClient`.
- `@shivaedev/mcp`: `betterAuthMcp` takes your tools and returns the whole endpoint. Pass it `audiences`, `name` and `version`, and drop your calls of `betterAuthOauthGrants` and `mcpRoutes`. Its `routes` now hold everything, and its `grants` are the Layer for the `services` of your host. The endpoint is served at the path of `resource`. Write `const mcp = yield* betterAuthMcp({ audiences: [{ tools: noteTools }], mounted, name: "Notes", resource, version: "1" })`, then `routes: Layer.mergeAll(mounted.routes, mcp.routes)` and `services: mcp.grants`.
- `@shivaedev/identity`: `OauthGrants.list(userId)` gives each client's `name` and `connectedAt` with its `clientId` and `scopes`, newest connection first, so a page can show them. It takes no `limit` and `offset` any more.
- `@shivaedev/identity`: `userProfiles`, its `UserProfile` types and `profiles` of `betterAuthMount` are gone; `UserDirectory` is the one place that answers names. Replace `userProfiles(mounted.profiles, ids)` with `(yield* UserDirectory).names(ids)`, with `UserDirectory` from `@shivaedev/identity/server/UserDirectory.ts`. A web server with `sessions`, in an app whose description names `auth: AppAuth` with roles, has it already. Only an app with its own host provides `betterAuthUserDirectory(AppAuth)` from `@shivaedev/identity/server/better-auth/userDirectory.ts`. It needs roles and does not know the picture.
- `@shivaedev/identity`: `UserDirectory.names` answers a `ReadonlyMap` from id to name instead of a list of `{ id, name }`, and takes any `Iterable` of ids, doubled ones too. Read one with `names.get(id)`, and delete the `Map` and the `Set` that you built around it. `AccountName` is gone.
- `@shivaedev/identity`: `authCall` takes only the call. An app's own refusal code from a hook now arrives as `UNKNOWN`, and the error in the failure's `cause` carries the `code` and the `message`. Remove the second argument; `AuthFailureWithCodes` and `AuthFailure.withCodes` go with it.
- `@shivaedev/identity`: `defineAuth` and `betterAuthMount` refuse a `database` in the Better Auth options, because auth always lives in the PostgreSQL that `SqlClient` is connected to. Remove the option.
- `@shivaedev/identity`: A new password from a reset link always ends every session and disconnects every AI client, since a thief may hold one. Remove `emailAndPassword.revokeSessionsOnPasswordReset`.
- `@shivaedev/identity`: Import `SignInPolicy` from `@shivaedev/identity/server/better-auth/signInGate.ts` instead of `server/better-auth/adapters/signInGate.ts`.
- `@shivaedev/native`: `startNative` and the parts of the phone app fail with one error, `NativeFailed` from `@shivaedev/native/client/NativeFailed.ts`. It takes the place of `NativeStartFailed`, `PageUpdateFailed`, `PushFailed` and `StoreUpdateFailed`, whose modules are gone. Catch the tag `"NativeFailed"` around `startNative`; `cause` and `message` stay as they were.
- `@shivaedev/react`: `deployUpdate` is gone. Delete it with the banner that you drew from it and the version that your build put into the page.
- `@shivaedev/server`: `appHost` takes no `config.buildVersion`, and `platform.hostVersion.watch` names the script of the page in `assets`. Serve your pages through `assets`; a host that serves them with a route of its own announces nothing.
- `@shivaedev/native`: `pageUpdate` and `takePageUpdate` are gone. Delete the bar that you drew from them; `NoticeHost` offers the new page.
- `@shivaedev/changes`: `collection` no longer takes a fourth argument that names lists over several columns, such as `ownerDay` for one person's day. Instead of `collection("entries", Schema.Number, { ownerId: Schema.String }, { ownerDay: ["ownerId", "day"] })` write `collection("entries", Schema.Number, { ownerId: Schema.String })`, and announce `entries.bucket.ownerId("alice")` instead of `entries.bucket.ownerDay({ ownerId: "alice", day: 1 })`. Keep `bucket(Schema.String)` on `ownerId` in the model. A query that filters by both columns then runs again for every change to that owner's entries.
- `@shivaedev/sql`: a repository no longer has `select`, which built a statement to place inside native SQL. Read with `findMany`, or write the whole statement as native SQL.
- `@shivaedev/sql`: `@shivaedev/sql/ChangeDeclarations.ts` is gone, and what `changes` returns has only `record`. To test which keys a write announces, use `expectPublished` from `@shivaedev/test-kits/sql/testing.ts`.
- `@shivaedev/contract`: a bound query's options take only `subject`. `headers` and `serializationKey` are gone; put what the server needs into the query's payload.
- `@shivaedev/contract`: live updates can no longer be paused. A `LiveStatus` has no `needsResync` and no `pending`, `LiveBound` carries no `paused`, and a status built by hand drops both fields.
- `@shivaedev/contract`: `makeLiveServer` and `LiveServer.stream` are gone. Provide `liveServerLayer` and call `subscribe` from `@shivaedev/contract/live-server/subscribe.ts` for query results, or `LiveServer.register` for the plain hints.
- `@shivaedev/contract`: a `ClientActivityState` has no `liveHints`; no reader of the state used it.
- `@shivaedev/contract`: `validateLiveGroup` is gone. The type `LiveGroup`, now imported from `@shivaedev/contract/LiveGroup.ts`, refuses a contract that is served without its `$changes` stream.
- `@shivaedev/contract`: the client's own modules `querySignals.ts`, `queryProgress.ts`, `wrapAtom.ts`, `withClientProtocol.ts`, `liveSyncRequest.ts` and `liveHintStream.ts` are gone. Read a query through its atom and `clientActivity`.
- `@shivaedev/access`: `canAccess` of a role set is gone, with the types `User` and `OwnPermission`. Compare the owner in the handler, as in `requirePermission(note.authorId === user.id ? ReadNotes : ReadNotes.any)`, or ask `hasPermission` the same way where a screen decides.
- `@shivaedev/errors`: `isConflict`, `isPreconditionFailed`, `isTooManyRequests`, `isPayloadTooLarge` and `isUnsupportedMediaType` are gone. Write `Effect.catchTag("Conflict", …)` in an Effect, or `error instanceof Conflict` in plain code.
- `@shivaedev/github`: `verifyWebhook` takes no schema and only checks the signature. Decode the body after it: `Schema.decodeUnknownEffect(Schema.fromJsonString(MySchema))(new TextDecoder().decode(body))`.
- `@shivaedev/github`: `github.text()` is gone. Use `github.read(path)` and decode its JSON; a file's content is in `content` as base64, and `listPullRequestFiles` gives the patch of each file.
- `@shivaedev/github`: `github.resource()` is gone. `github.observations()` names the resource of each observed limit.
- `@shivaedev/github`: the module `mergeResponseHeaders.ts` is gone, without a replacement.
- `@shivaedev/http`: the module `errorBody.ts` is gone. Pass `errorSchema` to `makeApiClient`, `filterStatus` or `checkStatus`.
- `@shivaedev/discord`: `rest/layer.ts` is gone. Provide `DiscordRest.layer` from `@shivaedev/discord/rest/service.ts`, which needs the same services as `layer` did.
- `@shivaedev/discord`: `DiscordRestLimits` and the modules under `rest-limits/` are gone; the limits are part of `DiscordRest`. In traces, the spans `DiscordRestLimits.wait`, `.observe` and `.refuse` are now `DiscordRest.wait`, `DiscordRest.observe` and `DiscordRest.refuse`.
- `@shivaedev/rate-limit`: limits are always counted in the application's PostgreSQL database, so they hold across servers and restarts. `memoryStore`, `postgresStore`, the `Store` service and custom stores are gone: delete the line that provides a store, such as `ports: memoryStore`. `rateLimit` takes `SqlClient` from the environment and fails with `SqlError` where it failed with `StoreError`. Rows whose window has ended are cleared by the next new window.
- `@shivaedev/rate-limit`: `postgresMigration` is gone, because the host of `@shivaedev/server` creates the table after the application's own migrations. An application that has a migration that runs it, such as `0005_auth_email_limits.ts`, keeps that file with its number and name, and puts the statement in place of the import:

  ```ts
  import { Effect } from "effect";
  import { SqlClient } from "effect/sql";

  export default Effect.gen(function* () {
  	const sql = yield* SqlClient.SqlClient;
  	yield* sql`create table rate_limit_windows (
  		key text primary key,
  		count bigint not null,
  		expires_at double precision not null
  	)`;
  });
  ```

  Do not delete the file: the next migration would take its number, and only the databases that already ran the old one would refuse it.
- `@shivaedev/rate-limit`: a test kit that calls `migratePostgres` or `makePostgresTestLayer` with its own `migrations` adds `rateLimitWindows` from `@shivaedev/rate-limit/rateLimitWindows.ts` to their `components`. Such a kit passes `components: [rateLimitWindows, ...migrations.components]` after `...migrations`. A kit that prepares its database through `appDatabase` or `migrateApp` has the table already.
- `@shivaedev/rate-limit`: `rateLimit` dies inside a transaction, because a rollback would forget the attempt. Call it before `transact`.
- `@shivaedev/rate-limit`: windows follow Effect's clock, so `postgresTestDatabase` is gone. A test moves past a window with `TestClock.adjust`.
- `@shivaedev/identity`: `betterAuthMount` and `accountDeletion` take `SqlClient` and no longer a rate limit `Store`, also when the Better Auth options bring their own database.
- `@shivaedev/server`: the host no longer provides a rate limit store. Limits on sign-in and in operations are counted in the application's database.
- `@shivaedev/sql`: `postgresChanges` takes no `heartbeatInterval`, `heartbeatTimeout` or `connectionSetting`, and `PostgresListenerError` is gone; delete them, a lost connection is replaced as before.
- `@shivaedev/server`: `config.changes` of `appDatabase` takes only `channel`.
- `@shivaedev/changes`: `CommandPublisher` has no `recover`; delete it from your own publisher.
- `@shivaedev/contract`: `resync()` of the live server returns nothing instead of the number of open streams.
- `@shivaedev/jobs`: `PgBossInspection` has no `changes` operation. Ask `busy` or one of the other reads again after a moment.
- `@shivaedev/jobs`: `queueSignal`, `inspectionPlan`, `inspectionChannel` and `localInspectionChanges` are gone with their files, and a job client's database needs no `listen`. Delete what you built on them, and ask `busy` instead.
- `@shivaedev/admin`: `adminApp` adds the ready Jobs, Users and Sessions pages itself. Delete your own screens around `JobsView`, `UsersView` and `SessionsView`, and write `adminApp({ screens: adminScreens, shell: AdminShell })`. The sessions screen signs out a person who ends their own session.
- `@shivaedev/admin`: `pgBossQueues` is gone, and so is its list of queues. An app whose description names `jobs` and an `auth` with roles needs nothing in its place: delete the jobs service that you made for the page. An app with its own host writes `services: RegisteredQueues.layer` from `@shivaedev/admin/server/RegisteredQueues.ts` in the registration that lists `Jobs`, and provides the queues with `Layer.succeed(AppQueues, [SendWelcome])` from `@shivaedev/admin/server/AppQueues.ts`.
- `@shivaedev/server`: The Jobs page shows every queue and schedule that a registration lists under `queues`, so list each one there. TypeScript refuses a queue whose payload schema needs a service to decode.
- `@shivaedev/server`: A web server with sessions whose sign-in has roles needs `services: accountDeletion(AppAuth)` in a registration, because the Users page deletes accounts. The compiler names the line when it is missing.
- `@shivaedev/identity`: The `roles` that `betterAuthUserDirectory`, `accountDeletion` and `accountRoleSeed` take need `holders`, so an object `{ grants, Role }` that you made by hand no longer compiles. Pass the role set from `roleSet` itself. The last person who may delete users is protected without a change to your roles.
- `@shivaedev/react`: The `signOut` that an app registers as part of its `auth` is an `Atom.AtomResultFn<void, …>`, as `Atom.fn<void>()` makes it, and the `session` in a registered session is an object with an `id` when it is there.
- `@shivaedev/server`: `rerunQuery` is gone from the exports. The host reruns the queries of an open page itself, so an app that used it deletes the import and serves its contract with `webHost`.
- `@shivaedev/server`: `assets` takes only `root`, and an address that is no file always opens the app. Write `assets: { root: "dist" }` for `assets: { root: "dist", spa: true }`. `index`, `mimeTypes` and `prefix` are gone: name the page `index.html` and serve it at `/`.
- `@shivaedev/server`: what `web` returns takes no `rpcPath`. Calls answer at `/rpc`, where the client sends them, so an API of your own moves to another address.
- `@shivaedev/server`: `appHost` takes no `preflight`. Name it in the app's description, for `webHost` and `workerHost`.
- `@shivaedev/server`: `PLATFORM_TRACE_INDEXED_ATTRIBUTES` and the `indexedAttributes` of `localTracing` are gone. Every attribute is in `data`: `SELECT DISTINCT trace_id FROM spans WHERE data ->> '$.attributes.orderId' = 'order-42'`.
- `@shivaedev/server`: `PLATFORM_TRACE_STORE` is gone. `pnpm dev` writes its traces to `node_modules/.cache/@shivaedev/server/traces.db`.
- `@shivaedev/server`: the types `EffectServices`, `HostPreflight` and `HttpHostFactory` are gone.
- `@shivaedev/form`: `Invalid` has no `formMessage`. Read the message about the form as a whole from `form.errorAt([])`.
- `@shivaedev/react`: `queryRoute` takes no `redirects`. A signed-out person goes to the sign-in page of the app on every route.
- `@shivaedev/react`: `NoticeDescriptor` and `NoticeFeedback` come from `@shivaedev/react/noticeTypes.ts` and no longer take a message type.
- `@shivaedev/react`: `permissionGuard` is one function that takes `session`, `signedOut`, `location` and `matches` together. Write `permissionGuard({ location, matches, session, signedOut })` instead of `permissionGuard({ session, signedOut })({ location, matches })`.
- `@shivaedev/react`: `SessionApp` takes the whole `authSession` as `session={auth.session}`, and `recheck` is gone. Delete the `useQuery(auth.session.atom)` and the screen you showed when the check failed; `SessionApp` shows `loadFailure` there, which receives `retry`.
- `@shivaedev/react`: `SessionApp` reports the errors that nothing caught. Delete your `useBrowserErrors()` above it, or each error is reported twice.
- `@shivaedev/sql`: `invalidateOnCommit` takes a list of keys only. Replace `invalidateOnCommit({ orders: [id] })` with `invalidateOnCommit([orders.item(id)])`, where `orders` is the table's `collection`. The type `InvalidationKeys` is gone; write `readonly unknown[]`.
- `@shivaedev/sql`: `advisoryXactLock` takes a text key only. Name the lock, as in `advisoryXactLock("import-books")`. Raw SQL that must meet it takes `pg_advisory_xact_lock(hashtextextended('import-books', 0))`.
- `@shivaedev/sql`: `where` of `makeFilter` takes the filter alone and always accepts `in` and comparisons. Delete the two booleans after it.

## 0.80.0 - 2026-12-23

### Breaking

- `@shivaedev/pr-watch` moved to [ShivaeDev/work-apps](https://github.com/ShivaeDev/work-apps), whose Work Fleet is the one application that uses it. No new version follows from this repository. The versions on npm stay, so a project that pins one keeps it.
- `@shivaedev/admin`: An address under `/admin` now gets the app's page with 200 like every other address of the app, and the browser shows sign-in, "not found" or the page. `adminDocuments`, the `documents` of `adminPages` and the type `AdminDocuments` are gone. The server still refuses every request of a page to a caller without the page's permission. Delete tests that expect 401, 403 or 404 for a page under `/admin`.
- `@shivaedev/server`: `appHost` has no `admin` option and `appModules` returns no `admin`. Remove `admin: modules.admin` from the host. The types `HostAdmin` and `HostPolicy` are gone; use `HostSessions` for the latter.
- `@shivaedev/identity`: `permissionRoute` is gone. Give the data a contract whose operations carry `permissionMiddleware`.
- `@shivaedev/native`: The phone app runs on Capacitor 9. Install `@capacitor/android`, `@capacitor/cli`, `@capacitor/core` and `@capacitor/ios` 9.2.0 and `@capacitor/app` 9.0.2, and for the parts you use `@capacitor/haptics` 9.0.0, `@capacitor/push-notifications` 9.0.2, `@capawesome/capacitor-app-update` 9.0.0, `@capgo/capacitor-native-navigation` 9.2.2 and `@capgo/capacitor-updater` 9.1.4. `@aparajita/capacitor-secure-storage` stays at 8.0.1. Then run `pnpm shivaedev-native sync`. The app still runs on Android 8 and iOS 16.4. The change reaches phones with your next store build.
- `@shivaedev/native`: Building for iOS needs Xcode 27, and building for Android needs the SDK platform `android-37.0`. A JDK from 21 to 27 works.
- `@shivaedev/native`: Two lines under `overrides` in `pnpm-workspace.yaml` keep one copy of Capacitor in the app, because the storage plugin still asks for Capacitor 8: `"@aparajita/capacitor-secure-storage>@capacitor/app": 9.0.2` and `"@aparajita/capacitor-secure-storage>@capacitor/core": 9.2.0`. It works without them.
- `@shivaedev/native`: `sync` points the `Package.swift` of a native plugin of your own at the app's Capacitor. Commit that change once.
- `@shivaedev/react`: Signing out removes everything a person typed into a form, also what they typed before the last page load. So does a page that finds nobody, or somebody else, signed in.
- `@shivaedev/react`: `SessionBoundary` and `SessionApp` keep drafts in the browser by themselves, so delete the `draftPersistence` setup. `maxAgeMs` and `maxBytes` are gone; a draft lives for seven days and holds up to 256 KiB, without the fields that do not fit.
- `@shivaedev/form`: A form stores nothing while nobody is signed in.
- `@shivaedev/form`: A `DraftStorage` of your own needs `keys(start)`, which lists the stored keys that begin with `start`, and its `removeItem` removes without a comparison when `expected` is missing. Under `SessionBoundary`, merge its `DraftStorageProvider` Layer into `persist`.
- `@shivaedev/form`: Drafts that an earlier version stored are not read again, and stay in the browser until the application removes their keys.
- `@shivaedev/react`: Every form of `useEditor` and `useCreate` keeps what a signed-in person typed over a reload, without an option. Delete `persistedDraft` from every call. Then ask one question for each form: does it stand for one record? If so, put the id of that record into `fixed`, or the text begun for one record shows up in the form of another.
- `@shivaedev/react`: An operation made by hand for `useEditor` or `useCreate` needs a `name`, under which the text is kept. `{ ...client.save, run }` has the name of its command already.
- `@shivaedev/react`: `fixed` says what the form is for, and the new `input` adds what is made at the moment of saving. Move ids and versions that a wrapped `run` made into `input`.
- `@shivaedev/form`: `usePersistedDraft`, `@shivaedev/form/unsavedWork.ts` and `@shivaedev/form/adapters/draftPersistence.ts` are gone. A form made with `form` keeps nothing; use `useEditor` or `useCreate`.
- `@shivaedev/native`: A page update no longer waits for text in a form, because the text is there again after the restart. `waitsFor` is `"saving"` or `"nothing"`; delete the words for `"typing"`. Text kept outside `useEditor` and `useCreate` is lost in a restart.
- `@shivaedev/identity`: `sweepExpiredSessions` takes the auth declaration. Write `sweepExpiredSessions(AppAuth)`.
- `@shivaedev/identity`: `accountSubject` is gone. Use `delegatedSubject` and answer in its service who may act for whom.
- `@shivaedev/rate-limit`: A store of your own needs a `forget(key)` beside `consume`.
- `@shivaedev/react`: `clientCrypto` is gone. Provide `SecureRandom.layerWebCrypto` and `Digest.layerWebCrypto` from `effect/crypto`.
- `@shivaedev/contract`: A client waits for the confirmation of its commands from every host. It no longer treats a host that sends no `Syncing` frame as one that confirms nothing. Hosts of `@shivaedev/server`, with or without a database, and `layerLiveMemoryProtocol` confirm already. A `$changes` handler that you write yourself, such as a mocked socket in a test, sends `{ "_tag": "Syncing" }` before its first result and `{ "_tag": "Synced", "ids": [n] }` once the results of command `n` are sent, and it answers `platform.liveSync.request` the same way.
- `@shivaedev/server`: `servedHandlers` requires `LiveServer` from `@shivaedev/contract/live-server/service.ts`. `appHost` provides it, with or without a database; handlers served outside `appHost` provide `liveServerLayer` from `@shivaedev/contract/live-server/layer.ts` with `Reactivity.layer`.
- `@shivaedev/react`: `useNow`, `useDebouncedValue`, `useDelay` and `useClock` read the clock of the app's connection and take no runtime. Remove the last argument. Outside `SessionApp`, render them under a `ConnectionProvider`.
- `@shivaedev/react`: `actionTrace` is gone. Pass its Effect to `useAction` as `{ run, runtime }`.
- `@shivaedev/github`: The scope of an App installation no longer takes `repositoryIds`. Name the repositories with `repositories: ["widgets"]`.
- `@shivaedev/identity`: `betterAuthMount` has no `onPasswordReset` and `server/better-auth/PasswordReset.ts` is gone. If your app used it to call `revokeAllClients`, delete that code: the mount does it. For anything else, use Better Auth's own `emailAndPassword.onPasswordReset` in the options of `defineAuth`.
- `@shivaedev/react`: `NoticeHost` shows all notices in one element at the end of the page and no longer below its children, so a notice from inside an open sheet stands above it and notices do not cover each other. Give that element its place with `className`, and delete a portal, a fixed column or a position of a single card of your own. A test that reads notices with `view.container.querySelector(…)` reads them from `document` instead; `screenDriver` finds their buttons by itself.
- `@shivaedev/server`: `appHost` is gone from `appDatabase.ts`. Write the description and call `webHost(app, web)`:
  - What `application` returned, or `routes`, `assets`, `aliasHosts`, `rpcPath` and `sessions`, is now what the Effect `web` returns. `services` there holds only what the web server alone needs; the services of the modules come with `modules`.
  - `modules` takes the result of `appModules(...)` as it is, without `yield*` or a spread. A single `group` with `handlers` becomes a module.
  - `postgresSettings` is `database.settings`, `migrations.table` is `database.migrationsTable` and `config.maxConnections` is `database.maxConnections`. Keep the name of your table: under another name every migration runs again.
  - `config.sensitiveKeys` is `sensitiveKeys`. `config.host`, `config.port` and `config.databaseUrl` are the variables `HOST`, `PORT` and `DATABASE_URL`; a test sets them with Effect's `ConfigProvider`. `config.buildVersion` and `migrations.release` come from `RAILWAY_GIT_COMMIT_SHA`. `config.applicationName` is gone.
  - No host migrates as it starts. Run `migrateApp(app)` before the deployment.
  - An app without a database keeps `appHost` from `appHost.ts`.
- `@shivaedev/server`: `workerHost` takes the description alone. `workers` and `services` come from the modules; what only the jobs need, such as the mailer, goes into `jobs.services`. An app that runs its jobs in the web server sets `jobs.runIn: "web"` and no longer merges `modules.workers` into its services.
- `@shivaedev/server`: the hosts always read and write snake_case columns. An app with quoted camelCase columns renames them in a migration first.
- `@shivaedev/server`: `appModules` no longer takes `replacements`. Start the test host from `{ ...app, replacements }`.
- `@shivaedev/server`: `browserErrors` and `browserTraces` are gone from every host. Delete them. A host always takes both kinds of reports, writes each error to its log and adds the user's id when somebody is signed in. It no longer refuses the reports of somebody who is signed out.
- `@shivaedev/server`: `AppHostInput.ts` and `AppHostFactory.ts` are gone. An app has no use for these types; `AppDescription` and `WebOptions` take their place.
- `@shivaedev/identity`: `requireAccess` and `@shivaedev/identity/server/requireAccess.ts` are gone. Call `requirePermission(record.ownerId === user.id ? UseTools : UseTools.any)` with the user of `SessionUser`.
- `@shivaedev/jobs`: `pgBossLayer` takes only `connectionString`, `max` and `schema`. Delete `migrate` and `stop` from every call. An app whose `jobsLayer.ts` only passed these on deletes that file and calls `pgBossLayer({ connectionString, max })`; both may be `undefined`.
- `@shivaedev/jobs`: `pgBossLayer` never installs or upgrades the queue tables, as `migrate: false` did. An app that left `migrate` out adds `pgBossSchema()` from `@shivaedev/jobs/server/schema.ts` to its migration `components`, and to those of `makePostgresTestLayer` in its tests. Without the tables, the start fails with `pg-boss is not installed`.
- `@shivaedev/jobs`: `pgBossSchema` needs `PgClient` from `@effect/sql-pg/PgClient` and no longer runs on another `SqlClient`. `appDatabase`, `postgresLayer` and `makePostgresTestLayer` already provide it.
- `@shivaedev/jobs`: `defineQueue` and `defineSchedule` have no `label`. Delete it: the Jobs page writes the name of the queue in words.
- `@shivaedev/admin`: the Jobs page shows a queue under its own name, written in words: `send-reminder` is "Send reminder". Stories that read the old labels there take the new text.
- `@shivaedev/react`: the page of another record is a new page. When a path parameter changes, as from `/notes/1` to `/notes/2`, `SessionApp` mounts the page anew, so an open panel, a waiting button or typed words of the first record do not show on the second. Delete a `key` made from a path parameter on a page. A layout route stays while only its children's parameters change, and a change of the search mounts nothing anew.
- `@shivaedev/github`: `upsertStickyComment` requires `appId`, and only edits a comment that this GitHub App wrote. Without it, the comment of anyone who wrote the same marker could be edited. Pass `appId: yield* (yield* GitHubApp).appId()`.
- `@shivaedev/admin`: An admin page is a module and a screen. `adminPage`, `serveAdminPage` and the types `AdminPage` and `ServedAdminPage` are gone, and so is the page file. Name the permission on the module with `middleware: permissionMiddleware(ReadStatistics)`, list the module itself in the registration, as in `admin: [Statistics]`, and move the address and the title into the screen: `adminScreen({ contract: Statistics, path: "/admin/notes", title: "Note statistics" }, (client) => ({ component }))`, where `Statistics` is the generated contract. The fields of `route` are now fields of the page itself, `detail` included. A module that asks for no permission is refused by TypeScript and stops the start of the server.
- `@shivaedev/admin`: `UsersPage`, `JobsPage` and `SessionsPage` hold `contract`, `path` and `title`. Their classes `UsersPermission` and `JobsPermission` are gone; use the permissions `ReadUsers` and `ReadJobs`.
- `@shivaedev/identity`: `permissionMiddleware(UseTools)` takes the permission and makes the check; there is no class and no name to write. Replace `class ToolsPermission extends permissionMiddleware<ToolsPermission>()("app/ToolsPermission", UseTools) {}` with `permissionMiddleware(UseTools)` where the class was used, and `permissionLayer(ToolsPermission)` with `permissionLayer(UseTools)`. A check of `UseTools` and one of `UseTools.any` are different checks. `SessionsPermission` and the file `sessionPermissions.ts` are gone; import `ManageSessions` from `@shivaedev/identity/roles.ts`.
- `@shivaedev/server`: The `admin` part of a registration lists modules, as in `admin: [Users, Jobs, Sessions]`.
- `@shivaedev/react`: `parseSearch` and `stringifySearch` are gone from `SessionApp` and `sessionRouter`. Remove them and the module they came from. The router reads the address as TanStack does, so a value of digits alone, such as `?token=2012`, is a number for an app that passed a parser of its own that read text. Search your client code for `validateSearch` and turn such a value into text where the page wants text: `typeof search.token === "string"` drops it.

## 0.79.0 - 2026-12-22

### Breaking

- `@shivaedev/agent`, `@shivaedev/agent-claude-code`, `@shivaedev/agent-codex`, `@shivaedev/agent-opencode`, `@shivaedev/agent-pi` and `@shivaedev/supervisor` are gone, because no app used them. The published versions stay on npm and get no more updates. Call a coding agent through its own SDK, or start it with `startCommand` from `@shivaedev/command`, which stops the child when your scope closes. Remove the six from your pnpm catalog if it lists them.
- the optional peers `@anthropic-ai/claude-agent-sdk`, `@earendil-works/pi-coding-agent` and `@modelcontextprotocol/sdk` are gone. Remove them if you installed them for the agent packages.
- `@shivaedev/admin`: `JobsView` and `UsersView` take only `api`, the page's client. The server says which queues, schedules and roles there are.
  - Write `<JobsView api={jobs} />`, and delete `queues`, `schedules` and the lists in the browser that fed them. The view now shows the `label` and `subject` columns of the definitions you pass to `pgBossQueues`, so put yours there. **Run now** appears for every schedule among them, for people whose role grants `RetryJobs`.
  - Write `<UsersView api={users} />`, and delete `roles`, `list`, `deleteUser` and `changeRole` with the action you made for it. `RoleNamesContext` still gives the roles their names.
- `@shivaedev/identity`: your own `UserDirectory` implementation needs `roles`: `roles: () => Effect.succeed(AppAccess.Role.literals)`.
- `@shivaedev/server`: The host's `assets` option takes only the options object, no longer a folder name. Write `assets: { root: "./public" }` instead of `assets: "./public"`.
- `@shivaedev/native`: The `@capgo/capacitor-updater` peer moves from 8.54.3 to 8.54.4. Install `@capgo/capacitor-updater@8.54.4`. A page update that was cut off when the app closed no longer stays on the phone. The fix reaches phones with your next store build.
- `@shivaedev/server`: `SESSION_LOOKUP_TIMEOUT` is no longer exported from `@shivaedev/server/prerenderedPages.ts`. The welcome page still waits one second for the session store.
- `@shivaedev/discord`: `DiscordRest.request` takes no `options`, and the type `RequestOptions` is gone; every answer has the one 1 MiB limit. Remove the fourth argument, and ask Discord for a smaller page when an answer is larger.
- `@shivaedev/react`: the `cause` and `refusal` of `useQuery` say why there is nothing to show, and are empty while `data` is there, except for a read the server now refuses the person (`denied`). Search your client code for `.cause` and `.refusal` of a query, and delete each place that shows an error beside data: the notice says it now. A screen that asks for the `cause` first and returns an error page can keep doing so, and a failed refresh no longer replaces its content. `result` still holds every failure. The state of a route's `useQuery()` and of `useLoaderQuery` has no `cause` and no `refusal`, because it always has data.
- `@shivaedev/react`: `QueryView` shows the content alone once there is data, without "Refreshing…" and without the failure of a refresh below it, inside a `<div aria-busy style="display: contents">`. Its `loading` and `failure` are called only while there is no data. A selector that expects the content as a direct child, such as `section > ul`, or a layout that styles the direct children, such as `space-y-4`, needs a look.
- `@shivaedev/react`: `useFirstSettled()` and `@shivaedev/react/RouterProvider.ts` are gone. Remove the screen that waited for the hook: a page from `queryRoute` opens with its data, and `QueryView` shows the loading state of every other query. Import `RouterProvider` from `@tanstack/react-router`; it takes the same props. Search for `useFirstSettled` and `react/RouterProvider` to find both.
- `@shivaedev/contract`: The client activity has no `firstSettled` and no `rendered`, and `@shivaedev/contract/warmQueries.ts` is gone. Remove `firstSettled` from an activity state that a test writes by hand. The `warm` list of `SessionBoundary` works as before.
- `@shivaedev/form`: `form` no longer takes `requiredMessages`. Give the field's schema the words: `Schema.String.check(Schema.isNonEmpty({ message: "Enter a name" }))`.
- `@shivaedev/form`: `form` no longer takes `checks` and `debounce`. Put a check that asks the server into the field's schema with `SchemaGetter.transformEffect`, or let the save reject the field.
- `@shivaedev/form`: `form` no longer takes `arrayKeys`. Give each row a string or number `id` that no other row has; a rejection follows its row by it.
- `@shivaedev/form`: A form no longer has `choices`, and neither has what `useField` returns. List the choices from the literals of the field's schema, such as `Visibility.literals`.
- `@shivaedev/form`: A form no longer has `omit` and `omitAt`. To let someone clear a value, make the field `emptyAsNull` or save its empty text; `revert` still removes an optional key that was added.
- `@shivaedev/form`: `rejecting` and `RejectField` are gone from `@shivaedev/form/fieldRejection.ts`. Call `submitter.fail(field, message)` in `onSubmit` for the failure that belongs to a field; `useCreate` and `useEditor` place declared field rejections by themselves.
- `@shivaedev/form`: The types `Checks`, `ArrayKeys`, `OptionalKeys` and `OptionalPath` are gone from `@shivaedev/form`.
- `@shivaedev/react`: `useCreate`, `useEditor` and `submission` no longer take `requiredMessages`, `checks`, `debounce` and `arrayKeys`; the notes for `@shivaedev/form` say what to write instead. `CreateOptions` and `EditorOptions` no longer take the save's error and the runtime's error as type arguments.
- `@shivaedev/native`: `useUnsavedWork` is gone. A page update waits by itself while a form on the screen holds unsaved changes. Delete `useUnsavedWork(form.dirty)`, and move text that you keep in `useState` into a form. A form in a closed dialog that stays in the page counts too, so discard its text when the dialog closes. An app that called the hook while a command runs deletes that call too, because a running command holds the update by itself.
- `@shivaedev/server`: A host without a database serves every contract's `$changes` stream itself, as a host with a database already did. It no longer uses a `$changes` handler that the application passes. Remove that handler and pass the handlers of `Api.application`. An application that must answer `$changes` itself serves the contract on its own RPC server.
- `@shivaedev/http`: `makeApiClient` no longer takes `privatePath`. Remove it. The request log of every client now shows a path segment that looks like an id as `:id`, and the application host masks the same segments in the spans it exports. An id that the outside API repeats in its own error text stays in `bodyExcerpt` and `errorBody`.
- `@shivaedev/http`: `ApiClientError` no longer has the reason `"circuit-store"`. A breaker that refuses a call gives `"circuit-open"`, whatever made it refuse.
- `@shivaedev/http`: `withinExchangeBudget` is gone. Write `Effect.timeoutOrElse({ duration, orElse: () => Effect.fail(...) })`. `DEFAULT_EXCHANGE_BUDGET` now comes from `@shivaedev/http/defaults.ts` and is the text `"30 seconds"`, which every Effect duration option takes.
- `@shivaedev/http`: `paginate.ts` is gone, because only `@shivaedev/github` used it. For another API, follow its `Link` header with Effect's `Headers.parseLink` and `Stream.unfold`, and check that the next address has the same origin.
- `@shivaedev/github`: import `PaginationLinkError` from `@shivaedev/github/errors.ts` instead of `@shivaedev/http/errors.ts`.
- `@shivaedev/errors`: `isIdentifierSegment` is no longer exported. Use `maskedPath`.
- `@shivaedev/webhooks`: `Receipt` is gone with `@shivaedev/webhooks/server/Receipt.ts`. Describe the columns of `webhook_receipts` that you read in a schema of your own.
- `@shivaedev/identity`: Nothing checks an idle connection every 30 seconds any more. The session and the guard's own rule (a permission, an account permission, a delegation rule) are checked before each update of a live query. Somebody who was signed out on another device keeps seeing what is already on the screen until the next change, the next request or the return to the tab, and never gets anything newer. A `stream()` that a handler writes itself is checked at its start and then runs until one side ends it: a stream that must notice an ended session asks for it itself.
- `@shivaedev/identity`: `revalidateStream`, `recheckSession`, `currentSessionContext`, `SocketSession`, `makeSocketSession`, `revalidateSession`, `SessionSnapshot`, `SubjectRecheck` and `socketMonitor` are gone. A custom authentication middleware pipes its effect through `recheckEachUpdate(rpc, userId, lookup)` from `server/recheckEachUpdate.ts`, also under `appHost`: without it a live query keeps the access it started with.
- `@shivaedev/server`: The host no longer closes a phone's open socket when its session ends, and a socket whose first frame names an ended or unknown session opens. Each call and live query on it answers `Unauthorized`, or `AuthUnavailable` while the session storage is down, as in a browser. Code that waited for close code 1011, or for 1008 after a sign-out, reads those failures instead.
- `@shivaedev/mcp`: `betterAuthMcp` takes only `mounted` and `resource`. It reads the roles from the mount, so an app that forgot `roles` no longer hides its permission-gated tools from everybody. It also reads the signing keys from the mount instead of fetching the app's own public address over HTTP. Remove `roles` and `jwks` from the call.
- `@shivaedev/contract`: `query` takes no `serverReads`, and `QueryServerReads.ts` is gone. A live query without `reads` already listens on what its repository and `readSql` reads filter by. When a handler learns its keys from a native `sql` read, record them in `run` before the statement that uses them: `yield* recordRead(keys)` from `@shivaedev/changes/readRecorder.ts`. A failure of that lookup is then a failure of `run`.
- `@shivaedev/contract`: `queryKeys.ts` is gone. The host resolves and checks a subscription's queries itself.
- `@shivaedev/admin`: `data` of `JobsRow` and `JobsDeadLetter`, and of the jobs that `RegisteredQueues` returns, is an `Option`. Read the payload with `Option.match(row.data, …)`; `None` means that the stored payload no longer fits the queue's Schema.
- `@shivaedev/jobs`: `readJobFailure(output)` takes only the output and returns `JobFailure | null`. Delete the queue argument and the `yield*`.
- `@shivaedev/jobs`: `decodeJob` and `decodeJobs` return `data` as an `Option`, and no longer fail with `PgBossPayloadError`. Read the payload with `Option.match(job.data, …)`; `None` means that the stored payload no longer fits the queue's Schema.
- `@shivaedev/sql`: `postgresChanges` no longer takes `listenerClient`. It listens through `client`, so give that pool at least two connections and point it at PostgreSQL directly or through a session-mode pooler.
- `@shivaedev/admin`: `JobsPage` and its module `Jobs` retry a failed job and run a schedule now, and `JobsPageWithRetry` and `JobsWithRetry` are gone.
  - If your app uses `JobsPageWithRetry`, import `JobsPage` from `@shivaedev/admin/jobs/Page.ts` and `Jobs` from `@shivaedev/admin/Jobs.ts`.
  - Remove `retry` and `runScheduleNow` from `JobsView`. The view takes both from `api`.
  - If your app used `JobsPage`, nobody loses a button and nobody gets one until a role grants `RetryJobs`. To show **Retry job** and **Run now** to a role's people, add it to the role: `role("admin", [ReadJobs, RetryJobs])`, with `RetryJobs` from `@shivaedev/admin/permissions.ts`.
  - Render `JobsView` inside `SessionApp` or a `PermissionBoundary`, from which it reads what the viewer may do.
- `@shivaedev/jobs`: The service from `makePgBoss` now only acts, and `PgBossInspection` reads. For `activeJobs`, `counts`, `deadLetteredJobs`, `failedJobs`, `getJob` and `health`, write `yield* PgBossInspection` in place of `yield* Jobs` and provide `PgBossInspection.layer` with your `pgBossLayer`. Replace `jobs.inspection()` the same way.
- `@shivaedev/jobs`: Import `PgBossInspection` from `@shivaedev/jobs/server/inspection/service.ts`. Replace the type `PgBossInspectionService` with `Context.Service.Shape<typeof PgBossInspection>`.
- `@shivaedev/jobs`: `getJob`, `failedJobs` and `deadLetteredJobs` return the stored payload as a `Redacted` value. For decoded, masked `data`, add `.pipe(Effect.flatMap(decodeJob(queue)))` to `getJob` and `.pipe(Effect.flatMap(decodeJobs(queue)))` to the listings, both from `@shivaedev/jobs/server/decodeJobs.ts`.
- `@shivaedev/jobs`: `PgBossInspection.jobs(queue)` is gone. Use `storedJobs(queue)`, or `jobs(queue)` of the testing controller in a test.
- `@shivaedev/jobs`: `health` takes the queues to read. Replace `health()` with `health([QueueA, QueueB])`.
- `@shivaedev/jobs`: `schedules()` lists every schedule. Delete its name and key arguments and filter the result.
- `@shivaedev/jobs`: `runScheduleNow` from `@shivaedev/jobs/server/adapters/runScheduleNow.ts` takes only the schedule and yields `PgBoss`.
- `@shivaedev/jobs`: Read spans are named `PgBossInspection.*`, not `PgBossInspectionReads.*`.
- `@shivaedev/admin`: `pgBossQueues` also requires the `PgBoss` client. Where a Layer provides `pgBossLayer(...)` to the jobs service with `Layer.provide`, write `Layer.provideMerge`.
- `@shivaedev/identity`: `signIn` of `betterAuthMount` takes only `accounts`, which is required; `rule` and `recheckInterval` are gone. Write a rule of your own as an Effect in the mount's `databaseHooks.session.create.before` and fail it with `{ code, message }` to refuse a sign-in. It runs at sign-in only, so revoke the sessions of a person who loses access later.
- `@shivaedev/identity`: `defineAuth` refuses `basePath` at compile time, because every client of the platform reaches auth at `/api/auth`. Remove the option.
- `@shivaedev/identity`: `authQuery` is gone, with `@shivaedev/identity/client/adapters/authQuery.ts`. Use `authSession` to read the session and `authCall` for every other call to the Better Auth client.
- `@shivaedev/identity`: `@shivaedev/identity/server/better-auth/clientIpHeaders.ts` is now `@shivaedev/identity/server/better-auth/setClientAddress.ts`.
- `@shivaedev/identity`: `withBearerSessions`, `hasSessionCookie` and `sessionHeaders` moved from `@shivaedev/identity/server/better-auth/adapters/bearerSessions.ts` to `@shivaedev/identity/server/better-auth/bearerSessions.ts`, and `cookieSessionResponse` to `@shivaedev/identity/server/better-auth/adapters/cookieSessionResponse.ts`.
- `@shivaedev/sql`: `updateColumns` of `upsert` and `upsertMany` takes column names only. The modes `add` and `keepOnNull` are gone. Write a counter that adds on conflict as a native `insert … on conflict do update` statement and announce the rows with `changes` from `@shivaedev/sql/changes.ts`.
- `@shivaedev/sql`: A repository's `upsert` with `updateWhere` returns an `Option` of `{ row, inserted }` in place of the tagged `Inserted`, `Updated` or `Unchanged` result, as `insertOrIgnore` does. Replace `result._tag === "Updated"` with `Option.isSome(result) && !result.value.inserted`, and `result._tag === "Unchanged"` with `Option.isNone(result)`.
- `@shivaedev/sql`: `upsertMany` with `updateWhere` returns only the rows it wrote and no result for an unchanged row. It sends one statement for up to 1,000 rows, so a batch that would write the same row twice fails with `SqlError`; remove duplicates before the call.
- `@shivaedev/sql`: `UpsertResult` is gone. Import `UpsertFilter` from `@shivaedev/sql/UpsertFilter.ts` in place of `@shivaedev/sql/conditionalUpsert.ts`.
- `@shivaedev/server`: `hostAssets` and its module are gone. Take `hostAssets({ root: "dist", spa: true })` out of `routes` and give the host the same options as `assets: { root: "dist", spa: true }`. With a deferred `application`, `assets` goes beside `routes` in what it returns.
- `@shivaedev/push`: `send` no longer takes `collapseId`, and `CollapseIdTooLong` is gone with it. Remove the field and the error's handling. Each message now shows as its own notification, and a repeated delivery still replaces its first copy. Phones with an older build of the app open the new messages, and messages that were queued before the upgrade are still delivered.
- `@shivaedev/push`: `definePush` no longer takes `answers.lifetime`. Remove it. An answer is always valid for a week.
- `@shivaedev/react`: A query route's `useQuery()` and `useLoaderQuery` no longer take `keepPreviousData`. A route already shows its loaded data, so remove the option; `useQuery(atom, { keepPreviousData: true })` stays for a query whose input changes on the page.
- `@shivaedev/react`: A loader of your own that fails with `Forbidden` shows the failure screen. Throw `notFound()` to answer a refusal as a page that does not exist. Query routes and route permissions do so as before.
- `@shivaedev/react`: `signInGuard` and `signInAtRoot` are gone. Use `permissionGuard`, which also sends a signed-out visitor to sign in.
- `@shivaedev/react`: `mountLive` is gone. `SessionApp` and `SessionBoundary` keep the connection open for the whole session. An application with neither calls `useAtomMount(client.runtime)` from `@effect/atom-react` at its root, with the client `makeClient` returned.
- `@shivaedev/server`: The type `AppLocalHostOptions` is gone. Pass the options to `appHost` with `policy: "loopback"`, which checks them.
- `@shivaedev/sql`: `int4Array` from `@shivaedev/sql/int4Array.ts` is gone. Use the array schema itself for an `int4[]` column, in every variant: `values: Schema.Array(Schema.Int)`. Empty lists work too.
- `@shivaedev/sql`: The type `RepositoryFilter` from `@shivaedev/sql/repositoryFilter.ts` is gone. Use `FindManyFilter` from the same module.
- `@shivaedev/native`: When `pageUpdate` is `ready`, it says `waitsFor: "nothing" | "typing" | "saving"`. Show the restart button when `waitsFor` is `"nothing"`. `"typing"` means that a form holds unsaved text, and `"saving"` that a command has no answer yet.
- `@shivaedev/server`: A setting that has the wrong form fails the start with `WrongSetting` from `@shivaedev/server/WrongSetting.ts`, where it failed with Effect's `ConfigError`. Code that catches `ConfigError` around a host catches `WrongSetting` too. A `DATABASE_URL` that is no URL and a `PORT` outside 0 to 65535 fail this way before anything uses them.
- `@shivaedev/jobs`: The Layer from `pgBossLayer` can also fail with `Config.ConfigError`. Add it where the app names that error type.

## 0.78.0 - 2026-12-22

### Changed

- Update `@shivaedev/admin` from 0.37.6 to 0.38.0.
- Update `@shivaedev/agent-opencode` from 0.7.9 to 0.7.10.
- Update `@shivaedev/contract` from 0.70.0 to 0.71.0.
- Update `@shivaedev/discord` from 0.9.7 to 0.9.8.
- Update `@shivaedev/email` from 0.12.5 to 0.12.6.
- Update `@shivaedev/events` from 0.5.7 to 0.5.8.
- Update `@shivaedev/github` from 0.28.2 to 0.29.0.
- Update `@shivaedev/http` from 0.19.0 to 0.20.0.
- Update `@shivaedev/identity` from 0.59.0 to 0.60.0.
- Update `@shivaedev/jobs` from 0.57.0 to 0.58.0.
- Update `@shivaedev/local-postgres` from 0.18.3 to 0.19.0.
- Update `@shivaedev/mcp` from 0.16.3 to 0.17.0.
- Update `@shivaedev/native` from 0.12.4 to 0.12.5.
- Update `@shivaedev/push` from 0.1.3 to 0.1.4.
- Update `@shivaedev/rate-limit` from 0.9.10 to 0.9.11.
- Update `@shivaedev/react` from 0.81.4 to 0.82.0.
- Update `@shivaedev/server` from 0.62.1 to 0.63.0.
- Update `@shivaedev/sql` from 0.64.0 to 0.65.0.
- Update `@shivaedev/webhooks` from 0.15.12 to 0.15.13.

### Breaking

- `@shivaedev/admin`: `adminApp` no longer takes `roleNames`. Before, an app wrote `adminApp({ modules, roleNames, shell })`. Now it writes `adminApp({ modules, shell })` and puts `<RoleNamesContext.Provider value={roleNames}>` from `@shivaedev/admin/client/RoleNamesContext.ts` around its `UsersView`. An app that never passed `roleNames` changes nothing.
- `@shivaedev/jobs`: `queue` takes only `policy`, `expireInSeconds`, `retryLimit`, `retryDelay`, `retryBackoff` and `retryDelayMax`.
  - Delete `heartbeatSeconds`, `warningQueueSize`, `deleteAfterSeconds` and `retentionSeconds`. `expireInSeconds` alone bounds an attempt. `JobContext` no longer has `heartbeatSeconds`.
  - Delete `maxDeferrals`. Every job may defer ten times.
  - Delete `partition`. The schema upgrade no longer covers partitioned queues, so before you upgrade, give such a queue a new name and list the old name in `retired`.
- `@shivaedev/jobs`: `queue.policy` no longer accepts `short` or `key_strict_fifo`. Write `stately` instead, which also holds one waiting job per key and runs one job per key at a time. It does not run a key's jobs in strict order. PostgreSQL keeps the policy of a queue that exists, so give the queue a new name and list the old name in `retired`.
- `@shivaedev/jobs`: `worker` takes only `batchSize` and `localConcurrency`. Delete every other option: a worker fetches again at once after a full batch and polls every two seconds. Import the `WorkerOptions` type from `@shivaedev/jobs/server/WorkerOptions.ts`.
- `@shivaedev/jobs`: `enqueue` no longer takes `priority`, `group`, `deadLetter`, `singletonSeconds` or `singletonNextSlot`. Delete them. To drop duplicates, give the queue a `key` and a policy such as `singleton`; nothing replaces the time slot of `singletonSeconds`.
- `@shivaedev/jobs`: A schedule no longer takes `missed`. Delete it.
- `@shivaedev/jobs`: `pgBossLayer` takes only `connectionString`, `max`, `migrate`, `schema` and `stop: { timeout }`, and `connectionString` is required. Delete every other option. Delete `graceful: true` from `stop`: a stop always lets running jobs finish until the timeout.
- `@shivaedev/jobs`: `PgBossClient` declares every function as required. A client from `JobsClientFactory` that lacks one no longer compiles, so implement it.
- `@shivaedev/github`: `GitHub` no longer has `createCheckRun`, `updateCheckRun`, `findLatestCheckRun` and `upsertCheckRun`, and `checkRunSchemas.ts` is gone. Use `write("POST", "/repos/{owner}/{repo}/check-runs", …)` to create a check run, `write("PATCH", …)` to update one and `listBounded` with `arrayKey: "check_runs"` to find one, each with a Schema of the fields you read.
- `@shivaedev/github`: `GitHub.listPages` is gone. Use `list(path)` and decode each page with `page.decode(Schema.Array(Item))`, or `listBounded` for an envelope or for skipping invalid items.
- `@shivaedev/github`: `GitHub.bytes` is gone. Use `text` for a text body and `downloadArtifactArchive` for an artifact.
- `@shivaedev/github`: `GitHub.getUser` is gone. Use `read("/user")` or `read("/users/{username}")` with your own Schema.
- `@shivaedev/github`: `GitHubApp.viewerRepositories` is gone. An application that needs it reads `/installation/repositories` and `getCollaboratorPermission` through `GitHubApp.installation(id)`.
- `@shivaedev/github`: `githubApp` no longer looks up an installation from `owner` and `repository`. Pass `installationId`; without one the client signs App JWTs. `GET /repos/{owner}/{repo}/installation` with such a client returns the ID.
- `@shivaedev/github`: `upsertStickyComment` no longer takes `author`. A GitHub App passes `appId` to edit only its own comment.
- `@shivaedev/github`: `tableCell` no longer takes a format. Its result is what `tableCell(text, "code")` returned.
- `@shivaedev/github`: `ListOptions` moved from `pagedLists.ts` to `ListOptions.ts`.
- `@shivaedev/server`: `nodeHttpServer` moved out of `adapters/`. Import it from `@shivaedev/server/nodeHttpServer.ts` instead of `@shivaedev/server/adapters/nodeHttpServer.ts`.
- `@shivaedev/local-postgres`: `sql`, `startPostgres` and `prepareDatabases` read the password only from the user part of the URL. Move the password from `?password=<password>` to `postgresql://<user>:<password>@127.0.0.1:55432/<database>`; PostgreSQL's client still understands the parameter, but then the password is visible in the process list.
- `@shivaedev/local-postgres`: The `docker` function no longer fails when its `env` option sets another `DOCKER_HOST` or `DOCKER_CONTEXT` than its first argument. It ignores the option; select the endpoint in the first argument.
- `@shivaedev/mcp`: `mcpRoutes` no longer takes `allowedOrigins`, and the endpoint refuses every request that names an Origin. Remove the option; clients outside a browser are not affected.
- `@shivaedev/mcp`: `betterAuthMcp` no longer returns `authenticate`, and `@shivaedev/mcp/InvalidTokenClaim.ts` is gone. Test token refusals over HTTP and read the claim from the logged warning.
- `@shivaedev/http`: `InvalidBodyLimit` is gone, and `ApiClientError` no longer has the reason `"invalid-limit"`. A body limit is a number you write in your own code, so nothing checks it when a response arrives; `NaN` and `Infinity` now mean no limit. Remove the handling of both.
- `@shivaedev/react`: `useCreate` and `useEditor` keep the `fields` and `runtime` of their first render. A changed schema used to replace the form and throw away what the person had typed, so a schema built during render replaced it on every render. When the fields themselves must change, give the component a different React `key`. A changed editor `query` still starts a new form.
- `@shivaedev/identity`: An open stream always checks its session again every 30 seconds, which was the default. `streamRevalidationInterval` is gone from `SessionPolicy` and `localOwner`, and `makeSocketSession()` and `revalidateSession(check)` take no interval. Delete the setting and the argument.
- `@shivaedev/server`: An open RPC socket always checks its session again every 30 seconds. Delete `streamRevalidationInterval` from the session policy you give the host.
- `@shivaedev/sql`: `aggregate` counts and takes `min` and `max`. `sum`, `avg`, `boolOr` and `boolAnd` are gone. Write a sum, an average or a boolean aggregate as native SQL with `SqlSchema`, for example `sum(amount)::text` decoded with `Schema.BigDecimalFromString`.
- `@shivaedev/sql`: A `tupleIn` in the `where` of `latestPerGroup` still filters the rows but no longer pins the groups, so the query ranks all matching rows. Pin each `partitionBy` field with equality, `null` or an `in` list to stop after `limit` rows per group.
- `@shivaedev/sql`: `tupleIn`, `latestPerGroup` and `deleteBatched` run on PostgreSQL only. Their fallbacks for other databases are gone.
- `@shivaedev/sql`: `BatchedDeleteUnavailable` no longer has a `reason`. It always means that `deleteBatched` was called inside a transaction.
- `@shivaedev/server`: The listener connection has no setting of its own: `LISTEN_DATABASE_URL` and `config.listenDatabaseUrl` are gone. `DATABASE_URL` must be a direct or session-mode connection; the listener keeps one connection of that pool. Behind a transaction pooler the host refuses to start and names the setting.
- `@shivaedev/contract`: `publicConfig` is gone. Declare an ordinary query that returns the public values.
- `@shivaedev/server`: `publicConfigLayer` is gone. Read the public values in that query's handler.

## 0.77.1 - 2026-12-22

### Changed

- Update `@shivaedev/native` from 0.12.3 to 0.12.4.

## 0.77.0 - 2026-12-22

### Changed

- Update `@shivaedev/admin` from 0.37.5 to 0.37.6.
- Update `@shivaedev/email` from 0.12.4 to 0.12.5.
- Update `@shivaedev/identity` from 0.58.0 to 0.59.0.
- Update `@shivaedev/mcp` from 0.16.2 to 0.16.3.
- Update `@shivaedev/native` from 0.12.2 to 0.12.3.
- Update `@shivaedev/react` from 0.81.3 to 0.81.4.
- Update `@shivaedev/server` from 0.62.0 to 0.62.1.

### Breaking

- `@shivaedev/identity`: With the OAuth provider plugin, `betterAuthMount` serves only the addresses that an app which connects needs: `/oauth2/authorize`, `/oauth2/consent`, `/oauth2/continue`, `/oauth2/introspect`, `/oauth2/public-client`, `/oauth2/register`, `/oauth2/revoke` and `/oauth2/token`. The addresses that manage clients and consents, `/oauth2/userinfo` and `/oauth2/end-session` answer with HTTP 404, and of the JWT plugin only `/jwks` is served. Delete the `disabledPaths` that closed them by hand, and call `auth.api` on the server where you need one.

## 0.76.0 - 2026-12-22

### Changed

- Update `@shivaedev/admin` from 0.37.4 to 0.37.5.
- Update `@shivaedev/agent-opencode` from 0.7.8 to 0.7.9.
- Update `@shivaedev/discord` from 0.9.6 to 0.9.7.
- Update `@shivaedev/email` from 0.12.3 to 0.12.4.
- Update `@shivaedev/github` from 0.28.1 to 0.28.2.
- Update `@shivaedev/http` from 0.18.1 to 0.19.0.
- Update `@shivaedev/identity` from 0.57.1 to 0.58.0.
- Update `@shivaedev/jobs` from 0.56.0 to 0.57.0.
- Update `@shivaedev/mcp` from 0.16.1 to 0.16.2.
- Update `@shivaedev/native` from 0.12.1 to 0.12.2.
- Update `@shivaedev/push` from 0.1.2 to 0.1.3.
- Update `@shivaedev/react` from 0.81.2 to 0.81.3.
- Update `@shivaedev/server` from 0.61.1 to 0.62.0.
- Update `@shivaedev/webhooks` from 0.15.11 to 0.15.12.

### Breaking

- `@shivaedev/jobs`: `PgBossInspection` moves from `server/inspection.ts` to `server/PgBossInspection.ts`. It loses `snapshot`, `queue` and `schemaVersion`, and the types `SnapshotQueue` and `UnfinishedJob`. Only the test controls read them. Use `jobs(queue)` for stored jobs and `health(queues)` for counts.
- `@shivaedev/server`: `adapters/makePlatformRuntime.ts` is gone. It carried Effect services into hosts outside Platform. Make the runtime with Effect's `ManagedRuntime.make(layer)`, which has the same `runPromise`, `runPromiseExit`, `contextEffect` and `dispose`. A Promise callback that needs the services of its request takes them with `Effect.context()` and runs with `Effect.runPromiseWith(services)`.
- `@shivaedev/server`: `subscriptionSignal.ts` is gone. It joined the abort signals of a request that a host outside Platform served. `appHost` interrupts a handler when its client disconnects; elsewhere join signals with `AbortSignal.any`.
- `@shivaedev/server`: `MAX_BODY_SIZE` and `config.maxBodySize` take 1 to 2147483647 bytes, and any other value stops the start with a config error. Zero used to refuse every call, and a larger number was accepted. Set the size of the largest call you want to allow.
- `@shivaedev/identity`: `betterAuthMount` serves only the Better Auth addresses that the declaration needs and answers every other one with HTTP 404. Without `emailAndPassword` the password, email-change and reset addresses are closed, and without a provider the social sign-in addresses are. Every other plugin that you declare keeps its own addresses. Delete the `disabledPaths` that closed password, account-linking or admin addresses by hand.
- `@shivaedev/identity`: `preset: "provider-only"` is gone. Delete it: an application that declares only `socialProviders` gets the same closed addresses. The preset also removed provider tokens from new accounts and turned the account cookie off. An application that wants no stored tokens removes them in `databaseHooks.account`.
- `@shivaedev/identity`: No application serves the Better Auth admin plugin's addresses, `/link-social`, `/unlink-account`, `/list-accounts`, `/account-info`, `/get-access-token`, `/refresh-token`, `/verify-password` or `/ok` any more. Call `auth.api` on the server instead.
- `@shivaedev/http`: `server/adapters/proxyRanges.ts` is gone. `proxyAddresses` from `server/adapters/trustedProxy.ts` turns the same list into Node's `BlockList`, which matches IPv4-mapped addresses by itself.
- `@shivaedev/identity`: `server/trustedProxyRanges.ts` is gone. Ask `trustedProxyPeer(trustedProxy)` from `server/adapters/local.ts` whether an address is a trusted proxy.
- `@shivaedev/jobs`: `changes` of `PgBossInspection` takes no queue and signals a change in any queue. Read the queue that you watch again after each signal.
- `@shivaedev/server`: `trustedOrigin.ts` is gone. Its `trustedOrigin(origin, trusted)` is `trusted.includes(origin)`.

## 0.75.0 - 2026-12-22

### Changed

- Update `@shivaedev/admin` from 0.37.3 to 0.37.4.
- Update `@shivaedev/agent-pi` from 0.10.1 to 0.10.2.
- Update `@shivaedev/contract` from 0.69.2 to 0.70.0.
- Update `@shivaedev/email` from 0.12.2 to 0.12.3.
- Update `@shivaedev/github` from 0.28.0 to 0.28.1.
- Update `@shivaedev/identity` from 0.57.0 to 0.57.1.
- Update `@shivaedev/jobs` from 0.55.0 to 0.56.0.
- Update `@shivaedev/mcp` from 0.16.0 to 0.16.1.
- Update `@shivaedev/native` from 0.12.0 to 0.12.1.
- Update `@shivaedev/push` from 0.1.1 to 0.1.2.
- Update `@shivaedev/react` from 0.81.1 to 0.81.2.
- Update `@shivaedev/server` from 0.61.0 to 0.61.1.
- Update `@shivaedev/webhooks` from 0.15.10 to 0.15.11.

### Breaking

- `@shivaedev/jobs`: `queue.notify` and the `useListenNotify` option of `pgBossLayer` are gone, because both are always on. Delete `notify: true` from your queues and `useListenNotify: true` from `pgBossLayer`.
- `@shivaedev/jobs`: `worker.notifyPollingIntervalSeconds` is gone, because `worker.pollingIntervalSeconds` now sets the one poll, two seconds by default. Delete it, or rename it to `pollingIntervalSeconds` if you need another interval than two seconds.
- `@shivaedev/contract`: `activityScreenSignal(activity)` stays pending until the client has finished all of its own work, now also a refresh or retry of a loaded query and every other finite call, so a story that settles after such an action reads the new value. A story may wait longer than before, and one whose query refreshes for ever, or that settles while it holds such an answer, fails with "The screen did not settle". The `settled` argument is gone: delete the `isClientIdle` you passed and any second wait after a refresh. A story that holds an answer reads the screen through a driver without `activity`.

## 0.74.0 - 2026-12-22

### Breaking

- The `pg-boss` peer moves from 12.40.1 to 12.42.1. Install `pg-boss@12.42.1`.
- `@shivaedev/github`: The response Schemas no longer cap the length of a login, name, SHA, URL, path or other string that GitHub answers with; the response byte limit bounds the answer. `@shivaedev/github/answerStrings.ts` and its `Login`, `Word`, `Name`, `AuthoredName`, `Url`, `Sha` and `Path` are removed. Use `Schema.String` instead.
- `@shivaedev/github`: `downloadArtifactArchive` no longer takes `entryLimit` and `compressionRatioLimit`. Remove both. An archive over 10,000 entries, or with an entry that unpacks to more than 100 times its compressed size, is always refused. `totalSizeLimit` and `byteLimit` stay.
- `@shivaedev/github`: `GitHubArtifactExtractionError` no longer has the reason `"invalid-limits"`. Remove its handling.
- `@shivaedev/jobs`: The `pg-boss` peer moves from 12.40.1 to 12.42.1. Install `pg-boss@12.42.1`. Its schema moves from version 48 to 49: the first deploy runs one migration, which adds an index to the job tables, and a host in check mode reports the pg-boss component as pending until it runs. A process of the previous release that restarts after that migration refuses to start with `migrate: false`, so finish the deploy instead of restarting old processes.
- `@shivaedev/jobs`: pg-boss itself now wakes a worker when a deferred or retried job comes due, so the adapter's own wake is gone. This works on queues with `queue: { notify: true }` and a client with `useListenNotify: true`. On any other queue a retry or deferral now starts at the worker's next poll, two seconds apart by default; turn both options on where a long polling interval must not delay a retry.
- `@shivaedev/jobs`: `@shivaedev/jobs/server/adapters/defaultClientFactory.ts` is gone. Replace `defaultClientFactory(options)` with `new PgBoss(options)` from `pg-boss`.
- `@shivaedev/agent-claude-code`: The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.335 to 0.3.347. Install `@anthropic-ai/claude-agent-sdk@0.3.347`. The SDK now ends a run as failed when auto mode could not check one of its actions; set `CLAUDE_CODE_DISABLE_UNCHECKED_ACTIONS_ERROR=1` to keep the old outcome.
- `@shivaedev/identity`: The `better-auth` and `@better-auth/oauth-provider` peers move from 1.7.29 to 1.7.30. Install both at 1.7.30.
- `@shivaedev/mcp`: The `better-auth` peer moves from 1.7.29 to 1.7.30. Install `better-auth@1.7.30`.
- `@shivaedev/native`: The `@capgo/capacitor-updater` peer moves from 8.54.0 to 8.54.3. Install `@capgo/capacitor-updater@8.54.3`. Its native half reaches phones with your next store build.
- `@shivaedev/server`: The `better-auth` peer moves from 1.7.29 to 1.7.30. Install `better-auth@1.7.30`.
- `@shivaedev/identity`: An auth declaration's options no longer accept `session.cookieCache`. Sessions are read from PostgreSQL on every request, so a revoked session is refused at its next one. Delete the line, usually `session: { cookieCache: { enabled: false } }`; Better Auth keeps the cache off without it.
- `@shivaedev/identity`: An auth declaration's options no longer accept `secondaryStorage`, because sessions live in PostgreSQL and nowhere else. Delete the option; people whose sessions were kept only there sign in again.
- `@shivaedev/identity`: A function generic over the declaration's options constrains them with `TOptions extends DeclaredOptions` instead of `Omit<BetterAuthOptions, "secret" | "trustedOrigins">`.

## 0.73.1 - 2026-12-22

### Changed

- Update `@shivaedev/native` from 0.10.8 to 0.11.0.

## 0.73.0 - 2026-12-21

### Changed

- Update `@shivaedev/admin` from 0.37.1 to 0.37.2.
- Update `@shivaedev/push` from 0.0.0 to 0.1.0.
- Update `@shivaedev/react` from 0.80.1 to 0.81.0.
- Update `@shivaedev/server` from 0.60.1 to 0.60.2.

### Breaking

- `@shivaedev/react`: `QueryView` shows a query's defect in place, with the application's failure wording and Retry, instead of throwing it to the route's failure screen. The rest of the page and its unsaved input stay, and the crash is still reported to `POST /_platform/errors`. `prerenderPages` still fails for a marketing page whose query crashes. An app that caught a query's crash in an error boundary around `QueryView` can delete that boundary, or render `query.cause` itself where the crash must replace the page.

## 0.72.3 - 2026-12-21

### Changed

- Update `@shivaedev/admin` from 0.37.0 to 0.37.1.
- Update `@shivaedev/agent-opencode` from 0.7.6 to 0.7.7.
- Update `@shivaedev/discord` from 0.9.4 to 0.9.5.
- Update `@shivaedev/email` from 0.12.0 to 0.12.1.
- Update `@shivaedev/github` from 0.27.0 to 0.27.1.
- Update `@shivaedev/http` from 0.17.0 to 0.18.0.
- Update `@shivaedev/identity` from 0.56.0 to 0.56.1.
- Update `@shivaedev/mcp` from 0.15.11 to 0.15.12.
- Update `@shivaedev/native` from 0.10.7 to 0.10.8.
- Update `@shivaedev/react` from 0.80.0 to 0.80.1.
- Update `@shivaedev/server` from 0.60.0 to 0.60.1.
- Update `@shivaedev/webhooks` from 0.15.8 to 0.15.9.

## 0.72.2 - 2026-12-21

### Changed

- Update `@shivaedev/github` from 0.26.3 to 0.27.0.
- Update `@shivaedev/webhooks` from 0.15.7 to 0.15.8.

## 0.72.1 - 2026-12-21

### Changed

- Update `@shivaedev/mcp` from 0.15.10 to 0.15.11.

## 0.72.0 - 2026-12-21

### Changed

- Update `@shivaedev/server` from 0.59.0 to 0.60.0.

### Breaking

- `@shivaedev/server`: `appHost({ migrations, postgresSettings, application })` refuses HTTP host options beside `application`, such as `aliasHosts`, `assets`, `browserTraces`, `routes`, `sessions`, `policy` or HTTP `config` keys, as a type error. The host never read them there and served only the options the `application` Effect returns, so an alias host or asset root given beside it was silently dropped. Move each such option into the object the `application` Effect returns; `config.sensitiveKeys` and the database `config` stay beside `application`.

## 0.71.0 - 2026-12-21

### Changed

- Update `@shivaedev/access` from 0.8.1 to 0.8.2.
- Update `@shivaedev/admin` from 0.36.9 to 0.37.0.
- Update `@shivaedev/agent-opencode` from 0.7.5 to 0.7.6.
- Update `@shivaedev/contract` from 0.69.0 to 0.69.1.
- Update `@shivaedev/discord` from 0.9.3 to 0.9.4.
- Update `@shivaedev/email` from 0.11.15 to 0.12.0.
- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.
- Update `@shivaedev/events` from 0.5.5 to 0.5.6.
- Update `@shivaedev/form` from 0.23.3 to 0.23.4.
- Update `@shivaedev/github` from 0.26.2 to 0.26.3.
- Update `@shivaedev/http` from 0.16.3 to 0.17.0.
- Update `@shivaedev/identity` from 0.55.8 to 0.56.0.
- Update `@shivaedev/jobs` from 0.53.1 to 0.54.0.
- Update `@shivaedev/mcp` from 0.15.9 to 0.15.10.
- Update `@shivaedev/native` from 0.10.6 to 0.10.7.
- Update `@shivaedev/rate-limit` from 0.9.8 to 0.9.9.
- Update `@shivaedev/react` from 0.79.2 to 0.80.0.
- Update `@shivaedev/server` from 0.58.9 to 0.59.0.
- Update `@shivaedev/sql` from 0.63.1 to 0.63.2.
- Update `@shivaedev/supervisor` from 0.5.5 to 0.5.6.
- Update `@shivaedev/webhooks` from 0.15.6 to 0.15.7.

### Breaking

- `@shivaedev/identity`: `LastRoleAssigner`'s `userId` is marked sensitive, so a client receives it as `<redacted>`. A client that showed or compared that id uses the id of the user it asked to change instead. An application RPC that declares a public `userId` in an operation that can fail with `LastRoleAssigner` fails at startup with `SensitiveFieldConflict`; mark that field sensitive too.
- `@shivaedev/server`: `safeOtlpSerialization` from `safeOtlpSerialization.ts` is now a function that takes the trusted proxy check and returns the serialization layer. Replace `safeOtlpSerialization` with `safeOtlpSerialization(trustedPeer)`, where `trustedPeer(address)` answers whether an address is the trusted proxy; `() => false` keeps every visitor address out of server spans.

## 0.70.8 - 2026-12-16

### Changed

- Update `@shivaedev/admin` from 0.36.8 to 0.36.9.
- Update `@shivaedev/email` from 0.11.14 to 0.11.15.
- Update `@shivaedev/identity` from 0.55.7 to 0.55.8.
- Update `@shivaedev/mcp` from 0.15.8 to 0.15.9.
- Update `@shivaedev/native` from 0.10.5 to 0.10.6.
- Update `@shivaedev/react` from 0.79.1 to 0.79.2.
- Update `@shivaedev/server` from 0.58.8 to 0.58.9.

## 0.70.7 - 2026-12-15

### Changed

- Update `@shivaedev/admin` from 0.36.7 to 0.36.8.
- Update `@shivaedev/contract` from 0.68.0 to 0.69.0.
- Update `@shivaedev/email` from 0.11.13 to 0.11.14.
- Update `@shivaedev/identity` from 0.55.6 to 0.55.7.
- Update `@shivaedev/mcp` from 0.15.7 to 0.15.8.
- Update `@shivaedev/native` from 0.10.4 to 0.10.5.
- Update `@shivaedev/react` from 0.79.0 to 0.79.1.
- Update `@shivaedev/server` from 0.58.7 to 0.58.8.

## 0.70.6 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.10.3 to 0.10.4.

## 0.70.5 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.10.2 to 0.10.3.

## 0.70.4 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.10.1 to 0.10.2.

## 0.70.3 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.10.0 to 0.10.1.

## 0.70.2 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.9.1 to 0.10.0.

## 0.70.1 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.9.0 to 0.9.1.

## 0.70.0 - 2026-12-15

### Changed

- Update `@shivaedev/admin` from 0.36.6 to 0.36.7.
- Update `@shivaedev/contract` from 0.67.0 to 0.68.0.
- Update `@shivaedev/email` from 0.11.12 to 0.11.13.
- Update `@shivaedev/identity` from 0.55.5 to 0.55.6.
- Update `@shivaedev/mcp` from 0.15.6 to 0.15.7.
- Update `@shivaedev/native` from 0.8.1 to 0.9.0.
- Update `@shivaedev/react` from 0.78.1 to 0.79.0.
- Update `@shivaedev/server` from 0.58.6 to 0.58.7.

### Breaking

- `@shivaedev/react`: `client/adapters/sendErrorReport.ts` and `client/reportCredential.ts` moved to `@shivaedev/contract/adapters/sendErrorReport.ts` and `@shivaedev/contract/reportCredential.ts`. Import them from there; `sendErrorReport` now takes `{ kind, message, stack }` and adds the page's address itself.

## 0.69.5 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.8.0 to 0.8.1.

## 0.69.4 - 2026-12-15

### Changed

- Update `@shivaedev/native` from 0.7.0 to 0.8.0.

## 0.69.3 - 2026-12-14

### Changed

- Update `@shivaedev/native` from 0.6.0 to 0.7.0.

## 0.69.2 - 2026-12-14

### Changed

- Update `@shivaedev/admin` from 0.36.5 to 0.36.6.
- Update `@shivaedev/email` from 0.11.11 to 0.11.12.
- Update `@shivaedev/identity` from 0.55.4 to 0.55.5.
- Update `@shivaedev/mcp` from 0.15.5 to 0.15.6.
- Update `@shivaedev/native` from 0.5.0 to 0.6.0.
- Update `@shivaedev/react` from 0.78.0 to 0.78.1.
- Update `@shivaedev/server` from 0.58.5 to 0.58.6.

## 0.69.1 - 2026-12-14

### Changed

- Update `@shivaedev/native` from 0.4.0 to 0.5.0.

## 0.69.0 - 2026-12-14

### Changed

- Update `@shivaedev/native` from 0.3.0 to 0.4.0.

### Breaking

- `@shivaedev/native`: `defineNativeApp` returns a type that knows the declared parts, and it and `startNative` no longer accept a value annotated as `NativeApp`. Remove the annotation and pass the declaration as `defineNativeApp` returned it.

## 0.68.0 - 2026-12-14

### Changed

- Update `@shivaedev/admin` from 0.36.4 to 0.36.5.
- Update `@shivaedev/email` from 0.11.10 to 0.11.11.
- Update `@shivaedev/identity` from 0.55.3 to 0.55.4.
- Update `@shivaedev/mcp` from 0.15.4 to 0.15.5.
- Update `@shivaedev/native` from 0.2.0 to 0.3.0.
- Update `@shivaedev/react` from 0.77.0 to 0.78.0.
- Update `@shivaedev/server` from 0.58.4 to 0.58.5.

### Breaking

- `@shivaedev/react`: In an installed app, which is a page whose named host is another origin than its own, a signed-out visitor at `/` goes to `/sign-in` instead of to the marketing home. Give a page that explains the app a path of its own, such as `/about`.

## 0.67.1 - 2026-12-14

### Changed

- Update `@shivaedev/admin` from 0.36.3 to 0.36.4.
- Update `@shivaedev/contract` from 0.66.3 to 0.67.0.
- Update `@shivaedev/email` from 0.11.9 to 0.11.10.
- Update `@shivaedev/identity` from 0.55.2 to 0.55.3.
- Update `@shivaedev/mcp` from 0.15.3 to 0.15.4.
- Update `@shivaedev/react` from 0.76.0 to 0.77.0.
- Update `@shivaedev/server` from 0.58.3 to 0.58.4.

## 0.67.0 - 2026-12-14

### Changed

- Update `@shivaedev/native` from 0.1.0 to 0.2.0.

### Breaking

- `@shivaedev/native`: The declaration requires what the projects are made from: `name`, `icon`, `mark`, `background` and `collects`. Add them to your `defineNativeApp` call.
- `@shivaedev/native`: `defineNativeApp` refuses an id that contains a word of the Java language, such as `com.example.native`, because Android cannot compile it, and a link that contains `%`, because Android and iOS compare such a path differently. Choose another id or path.

## 0.66.0 - 2026-12-14

### Changed

- Update `@shivaedev/admin` from 0.36.2 to 0.36.3.
- Update `@shivaedev/react` from 0.75.0 to 0.76.0.
- Update `@shivaedev/server` from 0.58.2 to 0.58.3.

### Breaking

- `@shivaedev/react`: An error that the `shell`, `notices` or `loadFailure` component throws while it renders under `SessionApp` or `sessionRouter` no longer reaches a React error boundary around the app. The failure screen shows in place of the whole app, without the shell, and the crash is reported to `POST /_platform/errors` once, and again when it fails again after Retry. Retry, Back and Forward render the app again. When `loadFailure` itself throws, the default failure screen shows in its place. Migration: delete the boundary around `SessionApp`, with its reset, reload and reporting code.
- `@shivaedev/react`: `FailureMessage` from `client/QueryView.ts` no longer takes a `heading`. Migration: render the heading beside it.

## 0.65.0 - 2026-12-14

### Added

- depends on `@shivaedev/native`.

## 0.64.0 - 2026-12-14

### Changed

- Update `@shivaedev/admin` from 0.36.1 to 0.36.2.
- Update `@shivaedev/email` from 0.11.8 to 0.11.9.
- Update `@shivaedev/identity` from 0.55.1 to 0.55.2.
- Update `@shivaedev/mcp` from 0.15.2 to 0.15.3.
- Update `@shivaedev/react` from 0.74.1 to 0.75.0.
- Update `@shivaedev/server` from 0.58.1 to 0.58.2.

### Breaking

- `@shivaedev/react`: under `SessionApp` and `sessionRouter`, a page that throws while it renders no longer reaches a React error boundary of the application's own, whether that boundary is around `SessionApp`, inside the `shell` or around an `Outlet` in a layout. The page shows the `loadFailure` screen with Retry inside the shell, and links, Back and Forward lead out of it. A route's `errorComponent` works as before: the nearest one, the page's own or a layout route's above it, receives the error and a `reset` in place of that screen. Migration: delete the boundaries you put around pages, with their reset and reload code. Move what such a boundary showed into `loadFailure`, which now also receives what a page threw as `error`, or, for the pages under one layout, into that layout route's `errorComponent`. Delete error reporting that only such a boundary did. Keep a boundary around `SessionApp` only for errors from the `shell`, `notices` or `loadFailure` components themselves.

## 0.63.2 - 2026-12-13

### Changed

- Update `@shivaedev/access` from 0.8.0 to 0.8.1.
- Update `@shivaedev/admin` from 0.36.0 to 0.36.1.
- Update `@shivaedev/agent-opencode` from 0.7.4 to 0.7.5.
- Update `@shivaedev/contract` from 0.66.2 to 0.66.3.
- Update `@shivaedev/discord` from 0.9.2 to 0.9.3.
- Update `@shivaedev/email` from 0.11.7 to 0.11.8.
- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/events` from 0.5.4 to 0.5.5.
- Update `@shivaedev/form` from 0.23.2 to 0.23.3.
- Update `@shivaedev/github` from 0.26.1 to 0.26.2.
- Update `@shivaedev/http` from 0.16.2 to 0.16.3.
- Update `@shivaedev/identity` from 0.55.0 to 0.55.1.
- Update `@shivaedev/jobs` from 0.53.0 to 0.53.1.
- Update `@shivaedev/mcp` from 0.15.1 to 0.15.2.
- Update `@shivaedev/rate-limit` from 0.9.7 to 0.9.8.
- Update `@shivaedev/react` from 0.74.0 to 0.74.1.
- Update `@shivaedev/server` from 0.58.0 to 0.58.1.
- Update `@shivaedev/sql` from 0.63.0 to 0.63.1.
- Update `@shivaedev/supervisor` from 0.5.4 to 0.5.5.
- Update `@shivaedev/webhooks` from 0.15.5 to 0.15.6.

## 0.63.1 - 2026-12-12

### Changed

- Update `@shivaedev/server` from 0.57.2 to 0.58.0.

## 0.63.0 - 2026-12-10

### Changed

- Update `@shivaedev/agent-pi` from 0.9.0 to 0.10.0.

### Breaking

- `@shivaedev/agent-pi`: The `@earendil-works/pi-coding-agent` peer moves from 1.7.0 to 1.8.0. Install `@earendil-works/pi-coding-agent@1.8.0`.

## 0.62.0 - 2026-12-10

### Changed

- Update `@shivaedev/admin` from 0.35.0 to 0.36.0.
- Update `@shivaedev/server` from 0.57.1 to 0.57.2.

### Breaking

- `@shivaedev/admin`: `adminApp({ modules, shell })` returns the admin area's `ClientModule` itself, and `adminArea.useNavigation()` and the `AdminArea` type are removed. To migrate, write `export const adminModule = adminApp({ modules, shell: AdminShell });`, pass `adminModule` where you passed `adminArea.module` (`clientApp([...modules, adminModule])`), and replace each `adminArea.useNavigation()` with `useAdminNavigation()` imported from `@shivaedev/admin/client/adminApp.ts`, dropping the member file's import of the area.

## 0.61.0 - 2026-12-10

### Changed

- Update `@shivaedev/admin` from 0.34.0 to 0.35.0.
- Update `@shivaedev/agent-claude-code` from 0.10.0 to 0.11.0.
- Update `@shivaedev/server` from 0.57.0 to 0.57.1.

### Breaking

- `@shivaedev/agent-claude-code`: The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.334 to 0.3.335. Install `@anthropic-ai/claude-agent-sdk@0.3.335`.

## 0.60.0 - 2026-12-10

### Changed

- Update `@shivaedev/admin` from 0.33.4 to 0.34.0.
- Update `@shivaedev/email` from 0.11.6 to 0.11.7.
- Update `@shivaedev/identity` from 0.54.0 to 0.55.0.
- Update `@shivaedev/mcp` from 0.15.0 to 0.15.1.
- Update `@shivaedev/react` from 0.73.0 to 0.74.0.
- Update `@shivaedev/server` from 0.56.4 to 0.57.0.

### Breaking

- `@shivaedev/admin`: a page has no `id`; its path, which must sit under `/admin/`, is its identity. Remove `id` from every `adminPage` call. A detail route is now `detail: { path, title }`: replace `detail: "/admin/jobs/$id"` with `detail: { path: "/admin/jobs/$id", title: "Job" }`.
- `@shivaedev/admin`: `adminRegistry`, `mergeAdminRegistries` (`registry.ts`), `registerAdmin`, `mergeAdminRegistrations` and `adminPermissionGuard` are removed. In each server registration, replace `admin: registerAdmin(adminRegistry(JobsPage, UsersPage), { jobs: Jobs, users: Users })` with `admin: [serveAdminPage(JobsPage, Jobs), serveAdminPage(UsersPage, Users)]`. A custom host replaces `mergeAdminRegistrations(...)` with `adminPages(...served)` and serves its `group`, `handlers` and `documents`.
- `@shivaedev/admin`: `adminDocuments(pages)` is now a global HTTP middleware that guards whichever route serves the documents, rather than wrapping a document handler; `appHost` mounts it from `admin`. Delete the application's own `adminDocuments(registration, handler)` route and pass `admin: modules.admin` to `appHost` (spreading `modules` does this). `/admin` and `/admin/` now open for a viewer holding any page's permission instead of the first page's.
- `@shivaedev/server`: `AppModule.admin` is a list of `serveAdminPage` results instead of a `registerAdmin` result, and `modules.admin` is `{ documents, pages }` instead of a merged registration. `DuplicateModuleQueue`'s `firstAdminPage` and `secondAdminPage` now carry the page's path instead of its id.
- `@shivaedev/react`: client modules no longer carry admin pages. The client module's `admin` part, `SessionRouting`'s `adminShell`, the `adminPages` route context, `AdminShellProps`, `AdminNavigation` and `matchAdminPage` are removed. Move each module's `admin.routes` into an `adminScreen(Page, (client) => ({ component, detail }))` beside its views and list the screens in the module's `admin` part, `clientModule(contracts, connect, { admin: [screen] })`, instead of returning `admin` from `connect`. Where the app composes its client, build `adminArea = adminApp({ modules, shell: AdminShell })` from `@shivaedev/admin/client/adminApp.ts` over the client module list, add `adminArea.module` to the list passed to `clientApp`, import `AdminShellProps` and `AdminNavigation` from that module, and delete the app's own `/admin` redirect route. A link into the admin area outside it reads `adminArea.useNavigation()` instead of the `adminPages` context.
- `@shivaedev/admin`: every app, Work Apps included, migrates with the steps above: on the server, each module's `admin` becomes its `serveAdminPage` list and the host takes `admin: modules.admin`; in the browser, each client module's `admin` part becomes a list of `adminScreen` values given as `clientModule`'s third argument, and one `adminApp({ modules, shell })` where the app composes its client collects them with the app's shell; an app that generates its module list keeps generating it, because adding or removing a module adds or removes its screens. The starter in `examples/starter` (`src/client/admin/area.ts`, `src/client/admin/foundationModule.tsx`, `src/modules/notes/client/module.tsx`, `src/server/admin/foundationRegistration.ts`) shows the result.

## 0.59.0 - 2026-12-09

### Changed

- Update `@shivaedev/admin` from 0.33.3 to 0.33.4.
- Update `@shivaedev/react` from 0.72.0 to 0.73.0.
- Update `@shivaedev/server` from 0.56.3 to 0.56.4.

### Breaking

- `@shivaedev/react`: `SessionRouting`'s `adminShell` now receives `AdminShellProps` from `@shivaedev/react/client/adminLayoutRoute.ts`: `children` and `pages`, the modules' admin pages the viewer may open, checked against the same permissions the admin guards apply. A shell that read `adminPages` from the root route context and filtered it with `useCan` takes `pages` from its props instead and drops both: `function AdminShell({ children, pages }: AdminShellProps)`.

## 0.58.0 - 2026-12-09

### Changed

- Update `@shivaedev/admin` from 0.33.2 to 0.33.3.
- Update `@shivaedev/react` from 0.71.0 to 0.72.0.
- Update `@shivaedev/server` from 0.56.2 to 0.56.3.

### Breaking

- `@shivaedev/react`: A client module's admin pages now route under one admin layout route that `SessionApp` builds, so the application's admin shell stays mounted while the viewer moves between admin pages, across modules too. Move each admin page's route from `routes(root)` into `admin: { pages, routes: (layout) => [...] }` with `getParentRoute: () => layout`, drop the admin shell each page rendered around itself, and pass the shell once as `adminShell` beside `shell` in the session routing. A redirect from `/admin` stays in `routes(root)`.

## 0.57.0 - 2026-12-09

### Changed

- Update `@shivaedev/access` from 0.7.7 to 0.8.0.
- Update `@shivaedev/admin` from 0.33.1 to 0.33.2.
- Update `@shivaedev/agent-claude-code` from 0.9.1 to 0.10.0.
- Update `@shivaedev/agent-opencode` from 0.7.3 to 0.7.4.
- Update `@shivaedev/agent-pi` from 0.8.2 to 0.9.0.
- Update `@shivaedev/contract` from 0.66.1 to 0.66.2.
- Update `@shivaedev/discord` from 0.9.1 to 0.9.2.
- Update `@shivaedev/email` from 0.11.5 to 0.11.6.
- Update `@shivaedev/errors` from 0.20.0 to 0.21.0.
- Update `@shivaedev/events` from 0.5.3 to 0.5.4.
- Update `@shivaedev/form` from 0.23.1 to 0.23.2.
- Update `@shivaedev/github` from 0.26.0 to 0.26.1.
- Update `@shivaedev/http` from 0.16.1 to 0.16.2.
- Update `@shivaedev/identity` from 0.53.1 to 0.54.0.
- Update `@shivaedev/jobs` from 0.52.1 to 0.53.0.
- Update `@shivaedev/mcp` from 0.14.3 to 0.15.0.
- Update `@shivaedev/rate-limit` from 0.9.6 to 0.9.7.
- Update `@shivaedev/react` from 0.70.0 to 0.71.0.
- Update `@shivaedev/server` from 0.56.1 to 0.56.2.
- Update `@shivaedev/sql` from 0.62.1 to 0.63.0.
- Update `@shivaedev/supervisor` from 0.5.3 to 0.5.4.
- Update `@shivaedev/webhooks` from 0.15.4 to 0.15.5.

### Breaking

- `@shivaedev/identity`: an app lists its browser origins once, as `{ allow, missing, sameOrigin? }` options on `betterAuthMount(auth, { origin })`; the mount builds the `trustedOrigins` policy it returns on `sessions.origin`, and Better Auth's CSRF and callback checks trust the same `allow` list. The declaration's Better Auth options no longer accept `trustedOrigins`. To migrate, delete `trustedOrigins` from the options you pass to `defineAuth` (and from any `Omit<BetterAuthOptions, "secret">` constraint, which becomes `Omit<BetterAuthOptions, "secret" | "trustedOrigins">`), move the options of the `trustedOrigins({ allow, missing, sameOrigin })` call you put on `SessionPolicy.origin` into the mount's options as `origin: { allow, missing, sameOrigin }`, and provide `mounted.sessions` as the `SessionPolicy` instead of spreading it beside your own `origin`. An app whose policy was `PUBLIC_URL`'s origin with `missing: "allow"`, or in development `sameOrigin: true` with an empty list, can drop `origin` entirely: that is the mount's default. A sibling or callback origin that only Better Auth trusted before now goes in the `allow` list, which also gives it credentialed CORS and RPC admission.
- `@shivaedev/identity`: `nativeTrustedOrigins` is removed from `server/better-auth/adapters/bearerSessions.ts`. Delete the call and list the browser origins it combined in the mount's `origin` options; the mount adds the declaration's `nativeOrigins` to Better Auth's trusted origins itself.
- `@shivaedev/mcp`: `betterAuthMcp` takes the whole mount as `mounted` instead of `auth` and `origin`, and its OAuth endpoints admit the mount's `sessions.origin`. Replace `betterAuthMcp({ auth: mounted.auth, origin, resource })` with `betterAuthMcp({ mounted, resource })` and move any origins you passed as `origin` into the mount's `origin` options.
- `@shivaedev/react`: a `NoticeHost` rendered inside another `NoticeHost` throws while it renders, so an app has one host and every notice shows in one place; a page the build prerendered still hydrates under the app's one host. An app that still mounts a host in its `shell` beside the one it passes `SessionApp` as `notices` removes the one in the `shell`.
- `@shivaedev/access`: `@shivaedev/access/requirePermission.ts` is removed; enforcing a grant during a request belongs to `@shivaedev/identity`. Replace `yield* requirePermission(yield* SessionUser, permission)` with `yield* requirePermission(permission)` from `@shivaedev/identity/server/requirePermission.ts`, which reads `SessionUser` from the environment and fails with the same `Forbidden`.
- `@shivaedev/access`: a role set's `hasPermission(role, permission)` is replaced by `grants(role)`, which returns the grants the role declares. Replace `Access.hasPermission(role, permission)` with `hasPermission(Access.grants(role), permission)`, using `hasPermission` from `@shivaedev/access/permission.ts`.
- `@shivaedev/access`: a role set's `requireAccess(user, permission, ownerId)` is removed, because it judged the role's declared grants instead of the session's resolved ones. Replace `yield* Access.requireAccess({ id, role }, permission, ownerId)` with `yield* requireAccess(permission, ownerId)` from `@shivaedev/identity/server/requireAccess.ts`, which reads `SessionUser` and no longer needs `Access.resolve(user.role)` first. `Access.canAccess(user, permission, ownerId)` stays as the boolean check.
- `@shivaedev/identity`: `hasPermission(user, permission)` is removed from identity. Replace it with `hasPermission(user.permissions, permission)` from `@shivaedev/access/permission.ts`, the one rule that permission middleware, `requirePermission` and the role set use.
- `@shivaedev/identity`: `@shivaedev/identity/permission.ts` is renamed to `@shivaedev/identity/permissionMiddleware.ts`; change the import path of `permissionMiddleware`.
- `@shivaedev/identity`: `RoleTables["roles"]` now picks `grants` and `Role` from the access policy instead of `hasPermission` and `Role`. A hand-built value passes the role set itself, or supplies `grants(role)`.
- `@shivaedev/sql`: `PostgresChangesOptions` no longer takes `retryDelay`. Remove the option; the listener now reconnects on the shared `backoff`.
- `@shivaedev/jobs`: The `pg-boss` peer moves from 12.40.0 to 12.40.1. Install `pg-boss@12.40.1`. Its schema stays at version 48, so no migration runs.
- `@shivaedev/agent-claude-code`: The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.333 to 0.3.334. Install `@anthropic-ai/claude-agent-sdk@0.3.334`.
- `@shivaedev/agent-pi`: `@shivaedev/agent-pi/adapters/runtime.ts` moves to `@shivaedev/agent-pi/adapters/openRuntime.ts`, and `loadSdk` moves from it to `@shivaedev/agent-pi/adapters/loadSdk.ts`. To migrate, import `openRuntime` and `loadSdk` from their new modules.

## 0.56.1 - 2026-12-08

### Changed

- Update `@shivaedev/admin` from 0.33.0 to 0.33.1.
- Update `@shivaedev/contract` from 0.66.0 to 0.66.1.
- Update `@shivaedev/email` from 0.11.4 to 0.11.5.
- Update `@shivaedev/identity` from 0.53.0 to 0.53.1.
- Update `@shivaedev/mcp` from 0.14.2 to 0.14.3.
- Update `@shivaedev/react` from 0.69.0 to 0.70.0.
- Update `@shivaedev/server` from 0.56.0 to 0.56.1.

## 0.56.0 - 2026-12-08

### Changed

- Update `@shivaedev/access` from 0.7.6 to 0.7.7.
- Update `@shivaedev/admin` from 0.32.1 to 0.33.0.
- Update `@shivaedev/agent-codex` from 0.9.0 to 0.9.1.
- Update `@shivaedev/agent-opencode` from 0.7.2 to 0.7.3.
- Update `@shivaedev/command` from 0.3.0 to 0.4.0.
- Update `@shivaedev/contract` from 0.65.0 to 0.66.0.
- Update `@shivaedev/discord` from 0.9.0 to 0.9.1.
- Update `@shivaedev/email` from 0.11.3 to 0.11.4.
- Update `@shivaedev/environment` from 0.1.0 to 0.2.0.
- Update `@shivaedev/errors` from 0.19.0 to 0.20.0.
- Update `@shivaedev/form` from 0.23.0 to 0.23.1.
- Update `@shivaedev/github` from 0.25.0 to 0.26.0.
- Update `@shivaedev/http` from 0.16.0 to 0.16.1.
- Update `@shivaedev/identity` from 0.52.0 to 0.53.0.
- Update `@shivaedev/jobs` from 0.52.0 to 0.52.1.
- Update `@shivaedev/local-postgres` from 0.18.1 to 0.18.2.
- Update `@shivaedev/mcp` from 0.14.1 to 0.14.2.
- Update `@shivaedev/rate-limit` from 0.9.5 to 0.9.6.
- Update `@shivaedev/react` from 0.68.0 to 0.69.0.
- Update `@shivaedev/server` from 0.55.0 to 0.56.0.
- Update `@shivaedev/supervisor` from 0.5.2 to 0.5.3.
- Update `@shivaedev/webhooks` from 0.15.3 to 0.15.4.

### Breaking

- `@shivaedev/contract`: every hand-written `query`, `command` and `stream`, with or without its own `rejections`, now carries `InternalServerError` and `ServiceUnavailable` in its type, its `error` schema and its `reject` builders, as operations written with `run` already did. Migrate by adding both cases to any exhaustive switch over an operation's failures, removing them from `rejections` where an operation listed them itself, and declaring both in any hand-written client copy of a contract's RPCs.
- `@shivaedev/contract`: `moduleHandlers` no longer wraps its handlers or a query's read policy in the errors package's boundary, because the server's application host now applies its one boundary to every handler it serves. Served by `appHost` or `appModules`, a module answers as before. Served without the host, such as by a native `RpcServer` in a story kit, an undeclared failure now reaches the RPC server unchanged instead of answering `ServiceUnavailable` or `InternalServerError`; serve the module through the host's `servedHandlers` when a kit needs the host's answers.
- `@shivaedev/errors`: `rpcBoundaryHandlers` from `rpcBoundaryHandlers.ts` is removed, and `rpcBoundary` moves from `boundary.ts` to `rpcBoundary.ts`, loses its `RpcBoundaryOptions` and `unexpected` option, and becomes internal to the server's host and MCP's `toolHandlers`. The server's `appHost` applies one boundary to every handler it serves, and it answers in the application's `BoundaryWording`. Migrate by deleting every `rpcBoundary(...)` and `rpcBoundaryHandlers(group, options, handlers)` wrapping and passing the handlers to the server's `rpcHandlers(group, handlers)` in place of `toLayer`, returning a plain object instead of `group.of(...)` wherever a handler leaves a failure undeclared, as the Work Fleet's `operations.ts` does with `.of`; a handler declares the failures its caller should see and leaves every other failure in its error channel, never ending it with `Effect.orDie`: the host answers an undeclared retryable failure, such as a `SqlError` for a lost connection, with `ServiceUnavailable` and any other with `InternalServerError`. Meander's live handlers (`cms/src/server/live/handlers.ts`, five wrappings), the Work Board's RPC handlers (`packages/work-board/src/server/rpc/handlers.ts`) and the Work Fleet's operations (`packages/work-fleet/src/operations.ts`) drop their wrapping this way. The Work Fleet's `unexpected: ServiceUnavailable` with `The integration is unavailable; inspect runtime diagnostics` becomes its `BoundaryWording`: `{ unavailable: "The integration is unavailable; inspect runtime diagnostics" }`, given to `appModules`' `wording`, or, when it serves through `appHost` or `hostRpcRoutes` without `appModules`, provided into its handlers as `handlers.pipe(Layer.provide(Layer.succeed(BoundaryWording, ...)))`, because the boundary reads the wording from the handlers' own context and ignores one merged beside them. An unexpected failure that is not retryable now answers `InternalServerError` in its `message` wording.
- `@shivaedev/errors`: `BoundaryWording`'s default holds both wordings, `message` as `UNEXPECTED_WORDING`, `Something went wrong. Try again.`, and `unavailable` as `UNAVAILABLE_WORDING`, `The service is unavailable. Try again later.`; an application that words only one keeps the other's default. The default `message` was `Internal server error`, so an `InternalServerError` the host answers without the application's own wording now reads `Something went wrong. Try again.` instead of `Internal server error`. Migrate any test or client copy that matched the old text, such as the Work Board's `liveOutcomes.ts` and `viewFailures.dom.spec.tsx`, which match `Internal server error`, or give the application its own `wording.message`.
- `@shivaedev/server`: `appHost` runs every served handler and live `$changes` subscription inside its one boundary, for reads and live reruns alike. A defect or undeclared failure in a hand-written `contract()` handler answers `InternalServerError` in the application's `BoundaryWording` instead of reaching the client as a defect with its message, and a retryable one answers `ServiceUnavailable`. The RPC span keeps the original exception, masked by the host's redaction policy. A native RPC whose error schema cannot carry `InternalServerError` answers an unexpected failure with an encode failure that carries none of its message, and the host reports both. No migration is needed beyond the `@shivaedev/errors` entry above.
- `@shivaedev/contract`: `makeClient` no longer takes `resume` or `resumeWindow`. The client reads its resume source from `ResumeSource` in `resume.ts`, an Effect reference in its atom runtime whose default watches the current window's visible `online`, `visibilitychange` and `pageshow` events. A native shell provides its source once, before it creates its clients and session check: `Atom.runtime.addGlobalLayer(Layer.succeed(ResumeSource, appResume({ native, window })))`, where `native` is the source it passed as `resume`.
- `@shivaedev/contract`: `resumeSignal` takes an atom runtime and reads that runtime's `ResumeSource`: replace `resumeSignal({ window, native })` with `resumeSignal(runtime)`, and provide a native source as above.
- `@shivaedev/contract`: the `resumeSources.ts` module and its `resumeSources({ window, native })` are removed; use `appResume({ window, native })` from `resume.ts`, which returns one combined source.
- `@shivaedev/react`: `SessionRuntime`, the `runtime` option of `authSession` and `rememberedAuthSession`, is now a full `Atom.AtomRuntime<never, unknown>` instead of an object with only `atom`, because the session check reads the runtime's `ResumeSource`; pass an `Atom.runtime(...)` result.
- `@shivaedev/github`: `githubApp(config)` decodes the App's private key while its Layer is built, whichever `Config` supplied it, and refuses a key that is not an RSA private key in PKCS#1 or PKCS#8 PEM with `Config.ConfigError` naming `GITHUB_APP_PRIVATE_KEY`, before any request. Such a key used to fail only when the first token was requested, as `GitHubAppError` with reason `"sign"`. Handle an unusable key where the application handles its other `ConfigError`s at startup, and delete startup code that requested a token, such as running the `GitHubToken` Effect after `Effect.isEffect`, only to check the key.
- `@shivaedev/github`: `appJwt` in `appJwt.ts` signs with the decoded key that the new `appSigner(credentials)` returns instead of decoding the PEM on each call, and `GitHubAppCredentials` holds that `signer` in place of `credentials`. Code that called them directly decodes once with `appSigner` and passes its result.
- `@shivaedev/github`: `GitHubAppError` no longer has the reason `"sign"`. The key is decoded when the Layer is built, so signing an App JWT afterwards can only fail on a defect, and `appJwt` dies instead of failing. Delete any branch that matched `reason === "sign"`; an unusable key arrives as the Layer's `ConfigError`.
- `@shivaedev/identity`: `TrustedOriginsOptions.sameOrigin` from `@shivaedev/identity/server/trustedOrigins.ts` is now `true` and no longer takes `trustedProxy`. Replace `trustedOrigins({ ..., sameOrigin: { trustedProxy } })` or `sameOrigin: {}` with `sameOrigin: true`, and delete the app's own `TRUSTED_PROXY` read that fed it. Same-origin trust now follows the proxy trust of the host's `HostClientAddress`, which `appHost` provides from `TRUSTED_PROXY`, so the forwarded authority is admitted only from that peer. Outside `appHost`, nothing is trusted unless the app provides `HostClientAddress`, so only direct loopback HTTP is admitted.
- `@shivaedev/server`: `hostApplicationRoutes(routes, bodySize)` from `@shivaedev/server/hostApplicationRoutes.ts` no longer takes client-address options or provides `HostClientAddress`; a host composed below `appHost` provides `HostClientAddress` to every route with a global middleware.
- `@shivaedev/identity`: `betterAuthMount`, and `provisionAdmin` with it, read the public origin through `publicOrigin`, so a deployment without `PUBLIC_URL` now fails at startup with a configuration error naming it instead of trusting loopback origins. Set `PUBLIC_URL` to the app's public URL wherever the host or `pnpm admin:create` runs as a deployment. Development and test processes without it keep the loopback defaults.
- `@shivaedev/react`: a page the viewer may not open always answers TanStack's not-found result, so the route renders the root route's `notFoundComponent` (`SessionApp`'s `notFound`) at its URL, or TanStack's default not-found screen when the app names none. This covers a guard's refusal, a loader or component query that fails with `Forbidden` or `QueryReadDenied`, and a session refreshed without the grant. Signed-out visitors still go to sign-in with their return location. Migration: pass your not-found page as `notFound` to `SessionApp`, and move any wording you kept on the forbidden screen there.
- `@shivaedev/react`: `SessionApp` and `sessionRouter` no longer take `forbidden` or `hidden`, `sessionRoot` no longer takes `hidden`, and `permissionGuard` no longer takes `hidden`. Migration: delete these props and options.
- `@shivaedev/react`: `Forbidden.ts` is removed. Migration: delete the `Forbidden` import and give the app a `notFound` page instead.
- `@shivaedev/react`: `PermissionBoundary` no longer takes `fallback`; it supplies `useCan()`, reruns the guards when grants change, and catches nothing. A query hook inside it whose query fails with `Forbidden` now throws TanStack's `notFound()` instead of the `Forbidden`, so the router renders its `notFoundComponent` with no error component in between. Migration: delete `fallback`, give a hand-built router's root a `notFoundComponent`, and delete any `Forbidden` branch in a route's `errorComponent`.
- `@shivaedev/react`: `PermissionContext` (`@shivaedev/react/PermissionContext.ts`) no longer carries `fallback`; its value is `{ refused, session }`, where `refused()` throws the router's not-found result. Migration: an app that provides the context itself renders `PermissionBoundary` instead.
- `@shivaedev/react`: `PermissionBoundaryError` is removed. Migration: delete it from `defaultErrorComponent`; a refusal no longer reaches an error component, and a loader of your own throws `notFound()` for a refusal.
- `@shivaedev/react`: query routes no longer take `redirects.refused`. Migration: delete it from the router context and from `queryRoute(..., { redirects })`; the refused route renders its not-found component at its own URL.
- `@shivaedev/react`: `@shivaedev/react/client/adapters/usePermissionFailure.ts` moves to `@shivaedev/react/client/usePermissionFailure.ts`. Migration: change the import path; inside `PermissionBoundary` the hook now throws the router's not-found result for a `Forbidden`.
- `@shivaedev/admin`: the Jobs and Sessions views no longer answer a refused read with their own "Permission required" alert. Inside `PermissionBoundary` the refusal renders the router's not-found page; outside it, the views show the shared refusal wording. Migration: drop any test or copy that looked for those alerts.

## 0.55.0 - 2026-12-08

### Changed

- Update `@shivaedev/admin` from 0.32.0 to 0.32.1.
- Update `@shivaedev/contract` from 0.64.0 to 0.65.0.
- Update `@shivaedev/email` from 0.11.2 to 0.11.3.
- Update `@shivaedev/github` from 0.24.0 to 0.25.0.
- Update `@shivaedev/identity` from 0.51.0 to 0.52.0.
- Update `@shivaedev/mcp` from 0.14.0 to 0.14.1.
- Update `@shivaedev/react` from 0.67.0 to 0.68.0.
- Update `@shivaedev/server` from 0.54.0 to 0.55.0.
- Update `@shivaedev/webhooks` from 0.15.2 to 0.15.3.

### Breaking

- `@shivaedev/identity`: `defineAuth` returns its options without a `secret` key, so spreading `AppAuth.options` into new options for `betterAuthMount` types the mounted Better Auth instance from those options instead of `Auth<never>`. Delete any `const { secret: _secret, ...options } = AppAuth.options` strip and spread `AppAuth.options` directly.
- `@shivaedev/github`: `githubApp()` decodes `GITHUB_APP_ID` as a positive integer, so text, zero or a negative value fails building the Layer with `Config.ConfigError` naming the variable, before any request. The App ID in `githubApp(config)` and `AppCredentials` is now a number: pass `appId: 123456` instead of `appId: "123456"`.
- `@shivaedev/identity`: `betterAuthMount` no longer returns `admittedSessions`. Spread `mounted.sessions` into `SessionPolicy` and delete the `provider: mounted.admittedSessions(getSession, listUserAccounts)` entry and any `adapters/` module that only fed Better Auth's `auth.api` lookups to it; the mount's provider already reads both and applies the sign-in policy and bearer selection.
- `@shivaedev/identity`: `@shivaedev/identity/server/adapters/betterAuthSessions.ts` is removed, with `betterAuthSessions`, `GetSession`, `GetProviderAccounts` and `SessionWithProviderAccounts`. Mount Better Auth with `betterAuthMount` and spread `mounted.sessions` into `SessionPolicy`. A provider other than Better Auth implements `SessionProvider` from `server/session.ts` as an Effect `get(headers)`; for provider accounts, its sessions match `ProviderAccountsSessionShape`.
- `@shivaedev/identity`: `@shivaedev/identity/server/better-auth/adapters/admittedSessions.ts` is removed, and `mountedSessions` from `server/better-auth/adapters/mountedSessions.ts` now takes `(auth, gate, bearerSessions, roles?)`. Use `mounted.sessions` instead of either.
- `@shivaedev/identity`: Import `TrustedOriginsOptions` from `@shivaedev/identity/server/trustedOrigins.ts`, beside `trustedOrigins`, instead of from `server/origin.ts`.
- `@shivaedev/react`: `useDeployUpdate` and `useUpdateBlocker` from `@shivaedev/react/client/adapters/useDeployUpdate.ts` are removed. Read `useAtomValue(update.state)` for `available` and `version`, and call `update.reload` from the reload control.
- `@shivaedev/react`: `deployUpdate` from `@shivaedev/react/client/deployUpdate.ts` no longer takes `activate`, and returns only `{ state, reload }`: `activation`, `controller`, `block` and `state.blocked` are gone, and it has no type parameter. Delete `activate`, write `ReturnType<typeof deployUpdate>` without one, and reload from the application's own control when `available` turns `true`.
- `@shivaedev/react`: `useUndoableChange` from `@shivaedev/react/client/useUndoableChange.ts` is removed. Dispatch the command with `useAction` and publish the Undo from its `notices.onSuccess` descriptor, whose `action.run` sends the inverse payload with the returned `version` as `expectedVersion`.
- `@shivaedev/react`: `useNewId` from `@shivaedev/react/client/adapters/useNewId.ts` is removed. Generate the id inside the Effect that needs it with `SecureRandom.uuidV4()` from `effect/crypto`.
- `@shivaedev/react`: `usePromiseAction` from `@shivaedev/react/client/adapters/usePromiseAction.ts` is removed. Wrap the call in `Effect.tryPromise` inside an `Atom.fn` atom created once in the application's own `adapters/` module, and pass that atom to `useAction`.
- `@shivaedev/react`: `authQuery` from `@shivaedev/react/client/authQuery.ts` is removed. Build the same atom family directly: `Atom.family((input) => Atom.make(read(input)))` from `effect/reactivity/Atom`, where `read` is identity's `authQuery` reader, and render it with `useQuery`.
- `@shivaedev/react`: `QueryViewDefaults`, `QueryViewRenderers` and `defaultQueryViewRenderers` from `@shivaedev/react/client/QueryView.ts` are removed. Pass `loading` and `failure` to each `QueryView` that needs its own layout; without them it shows the package's default.
- `@shivaedev/react`: `useQuery` no longer takes `notice`, and `QueryOptions` from `@shivaedev/react/client/resultState.ts` has no type parameter. Delete the option: a plain query's failure shows in its `QueryView`, and a route's loaded query, `useLoaderQuery` or an editor publishes its failed refreshes through `failures` or `queryFailures`.
- `@shivaedev/react`: `SessionBoundary` no longer takes `queryRetention`. Delete the prop; query retention keeps its fixed policy of five minutes, 100 idle results and about 5 MB stored.
- `@shivaedev/contract`: the `queryRetention` atom and the `QueryRetentionOptions` type from `@shivaedev/contract/queryRetention.ts` are removed, so `capacity`, `timeToLive` and `storedBytes` can no longer be set and retention can no longer be turned off. Delete any `registry.set(queryRetention, …)`: idle query results are kept for five minutes, at most 100 per registry, and at most 100 results and about 5 MB of them are stored with `persist`.
- `@shivaedev/react`: `SessionApp`, `sessionRouter` and the `SessionRouting` type no longer take `onCatch`, because the session router now reports each error a route's error boundary catches to `appHost`'s `POST /_platform/errors` route itself, as `useBrowserErrors` reports uncaught ones. Delete `onCatch` and your re-dispatch helper.
- `@shivaedev/react`: `permissionGuard` from `@shivaedev/react/adapters/permissionGuard.ts` no longer takes `origin`. Delete the option: a guest page's `returnTo` is followed only when it is a path on the app, and any absolute URL, the app's own origin included, lands on `/`, as it already did for a guard built without `origin`. Under `SessionApp` this now holds too.
- `@shivaedev/react`: `browserTracing` from `@shivaedev/react/client/adapters/browserTracing.ts` no longer takes `serviceVersion`. Delete the option; browser spans name only their `serviceName`.
- `@shivaedev/react`: `browserTracing` no longer takes `exportInterval`. Delete the option; browser spans export on Effect's default interval and whenever the page hides.
- `@shivaedev/server`: `config` on `appHost` and `appDatabase` (`HostCoreOptions` in `@shivaedev/server/hostOptions.ts`) no longer takes `trustedProxy`. Set the `TRUSTED_PROXY` environment variable to the same addresses or CIDR ranges instead. `hostTransport` from `@shivaedev/server/hostTransport.ts` reads only `TRUSTED_PROXY`, and the `TrustedProxyRequired` message names only that setting. The `HostClientAddress` that `appHost` provides to its routes, which `@shivaedev/identity` 0.51.0's auth mount reads, now comes from `TRUSTED_PROXY` and `AUTH_CLIENT_IP_HEADER` only; the `trustedProxy` option that 0.51.0's notes name is gone.
- `@shivaedev/server`: `AssetOptions` from `@shivaedev/server/AssetOptions.ts`, the `assets` option of `appHost` and `hostAssets`, no longer takes `cacheControl` or `documentHeaders`. Delete them; HTML answers `no-store` with `frame-ancestors 'none'` and `X-Frame-Options: DENY`, fingerprinted assets `public, max-age=31536000, immutable` and other files `no-cache`.
- `@shivaedev/server`: `@shivaedev/server/assetHeaders.ts` no longer exports `documentHeaders`. `assetHeaders(options, file, pathname)` is now `assetHeaders(options, file)`, and `pageHeaders(options, pathname)` is now `pageHeaders(pathname)`.
- `@shivaedev/server`: `MigrationOptions` from `@shivaedev/server/MigrationOptions.ts`, the `migrations` option of `appDatabase`, `appHost` and `workerHost`, no longer takes `waitTimeout` or `progressInterval`. Delete them; `"wait"` mode fails after five minutes behind and logs `Still waiting for database migrations` every 30 seconds.
- `@shivaedev/server`: `localTracing` from `@shivaedev/server/localTracing.ts` and its `LocalTracingOptions` no longer take `retainedRuns` or `flushInterval`. Delete them; the recorder keeps the five latest finished runs and writes pending spans every second.

## 0.54.0 - 2026-12-08

### Changed

- Update `@shivaedev/access` from 0.7.5 to 0.7.6.
- Update `@shivaedev/admin` from 0.31.2 to 0.32.0.
- Update `@shivaedev/agent-codex` from 0.8.3 to 0.9.0.
- Update `@shivaedev/agent-opencode` from 0.7.1 to 0.7.2.
- Update `@shivaedev/command` from 0.2.0 to 0.3.0.
- Update `@shivaedev/contract` from 0.63.1 to 0.64.0.
- Update `@shivaedev/discord` from 0.8.1 to 0.9.0.
- Update `@shivaedev/email` from 0.11.1 to 0.11.2.
- Update `@shivaedev/errors` from 0.18.0 to 0.19.0.
- Update `@shivaedev/form` from 0.22.2 to 0.23.0.
- Update `@shivaedev/github` from 0.23.1 to 0.24.0.
- Update `@shivaedev/http` from 0.15.0 to 0.16.0.
- Update `@shivaedev/identity` from 0.50.0 to 0.51.0.
- Update `@shivaedev/jobs` from 0.51.0 to 0.52.0.
- Update `@shivaedev/local-postgres` from 0.18.0 to 0.18.1.
- Update `@shivaedev/mcp` from 0.13.2 to 0.14.0.
- Update `@shivaedev/rate-limit` from 0.9.4 to 0.9.5.
- Update `@shivaedev/react` from 0.66.0 to 0.67.0.
- Update `@shivaedev/server` from 0.53.1 to 0.54.0.
- Update `@shivaedev/supervisor` from 0.5.1 to 0.5.2.
- Update `@shivaedev/webhooks` from 0.15.1 to 0.15.2.

### Breaking

- `@shivaedev/admin`: `client/timestampText.ts`: `DateDisplay` is removed and `timestampText(time)` takes no second argument; it writes the time in the runtime's locale and time zone. Drop the argument.
- `@shivaedev/admin`: `client/UsersView.ts`: `UsersViewProps` no longer has `locale`, `timeZone` or `roleLabels`; times show in the browser's locale and time zone, and the role cell and role select show each role's key. Delete the three props.
- `@shivaedev/admin`: `client/SessionsView.ts`: `SessionsViewProps` no longer has `locale` or `timeZone`; times show in the browser's locale and time zone. Delete both props.
- `@shivaedev/admin`: `client/JobsView.ts`: `JobsViewProps` no longer has `locale` or `timeZone`; times show in the browser's locale and time zone. Delete both props.
- `@shivaedev/command`: `startCommand` no longer reads the child's output in the background. Output is read when a caller reads `stdout`, `stderr` or `result`. Migrate a caller that works while the child runs by reading `result` (or the streams) in a fiber it forks, as in `yield* Effect.forkScoped(running.result)`.
- `@shivaedev/agent-codex`: `codexLayer` starts `codex app-server` through `@shivaedev/command` and now requires `ChildProcessSpawner` from `effect/process`; provide `NodeServices.layer` from `@effect/platform-node/NodeServices`. Import `ProcessSpawner`, `LineProcess` and `spawnLineProcess` from `@shivaedev/agent-codex/ProcessSpawner.ts` instead of `@shivaedev/agent-codex/adapters/process.ts`. A custom `ProcessSpawner` returns an Effect of its `LineProcess` (`Effect.succeed(peer)` for a fixed one) instead of the process itself, and `LineProcess` is stream-based: replace `onLine`, `onStderr` and `onExit` listeners with `stdout` and `stderr` streams of lines and an `exitCode` Effect, return `write(line)` as an Effect, and rename `kill()` to the `endInput` Effect, which closes the process's input. `connect` moves from `@shivaedev/agent-codex/adapters/connect.ts` to `@shivaedev/agent-codex/connect.ts` and returns an Effect: it takes the `LineProcess`, the timeout and one handlers object whose `notified`, `serverRequest` and `exited` return Effects, instead of three callbacks.
- `@shivaedev/contract`: `live()` from `@shivaedev/contract/live.ts` no longer takes `retryDelay`. A live subscription always retries after one second and backs off to a nominal 30 seconds. Drop the option.
- `@shivaedev/contract`: `liveRetry()` from `@shivaedev/contract/liveRetry.ts` no longer takes `delay` in its options. It always starts its backoff at one second. Pass only `resume`, or no options.
- `@shivaedev/discord`: the `request` helper and its module `@shivaedev/discord/request.ts` are gone; `DiscordRest.request` is the one way to call Discord's REST API. Replace `request(method, path, Schema, body, options)` with `(yield* DiscordRest).request(method, path, body, options).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema)))`, importing `DiscordRest` from `@shivaedev/discord/rest/service.ts`. A call that decoded with `Schema.Unknown` drops the decode. Spans lose the outer `Discord.request` span; each call is traced as `DiscordRest.request`.
- `@shivaedev/server`: `redactingDiagnostics` moves from `@shivaedev/server/adapters/redactingDiagnostics.ts` to `@shivaedev/server/redactingDiagnostics.ts`. Update the import path.
- `@shivaedev/jobs`: `workerDiagnostics` is removed. Job registration now masks every worker log line, including attempt logs and retry wakes, so remove calls to it; to mask your own logger, use `redactingLogger` from `@shivaedev/errors/adapters/redactingLogger.ts`.
- `@shivaedev/server`: import `fetchRoute` from `@shivaedev/http/server/fetchRoute.ts` instead of `@shivaedev/server/fetchRoute.ts`. Its span is now `Http.fetchRoute`.
- `@shivaedev/identity`: import `HostClientAddress` from `@shivaedev/http/server/HostClientAddress.ts` instead of `@shivaedev/identity/server/HostClientAddress.ts`. Its id is now `@shivaedev/http/HostClientAddress`; `appHost` still provides it from its configuration.
- `@shivaedev/identity`: import `clientAddress`, `clientIpHeaderConfig`, `ClientAddress` and `ClientAddressOptions` from `@shivaedev/http/server/clientAddress.ts` instead of `@shivaedev/identity/server/clientAddress.ts`.
- `@shivaedev/identity`: import `TrustedProxy`, `proxyAddresses`, `proxyMatches` and `ipAddress` from `@shivaedev/http/server/adapters/trustedProxy.ts` instead of `@shivaedev/identity/server/adapters/trustedProxy.ts`, and `proxyRanges` and `addProxyAddress` from `@shivaedev/http/server/adapters/proxyRanges.ts` instead of `@shivaedev/identity/server/adapters/proxyRanges.ts`.
- `@shivaedev/identity`: `betterAuthMount` no longer reads `TRUSTED_PROXY` or `AUTH_CLIENT_IP_HEADER` itself. Its routes serve Better Auth through `fetchRoute` and resolve the client address, for session addresses and auth rate limiting, from the host's one `HostClientAddress`, which `appHost` provides from its `trustedProxy` and `AUTH_CLIENT_IP_HEADER`. An auth mount served outside `appHost` provides `HostClientAddress` itself; without it every request uses its connection peer address.
- `@shivaedev/identity`: `mountSettings` from `server/better-auth/mountSettings.ts` reads neither `TRUSTED_PROXY` nor `AUTH_CLIENT_IP_HEADER`, and its result no longer has `clientIpHeader` or `trustedProxy`. Resolve a request's client address through `HostClientAddress` instead.
- `@shivaedev/identity`: auth routes read request bodies within `HttpIncomingMessage.MaxBodySize`, which `appHost` provides from `maxBodySize` or `MAX_BODY_SIZE`, and answer a larger body 413 before Better Auth runs. An auth mount served outside `appHost` provides `MaxBodySize` itself; without it every auth request with a body, such as sign-up and sign-in, is answered 413.
- `@shivaedev/form`: Remove `number` from `@shivaedev/form/field.ts`. Declare a required numeric input field as `Schema.Trim.pipe(Schema.decodeTo(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString))))`, which is what `number()` composed; `Schema.FiniteFromString` alone decodes a blank input to `0`. For `number({ optional: true })`, where a blank input means `null`, declare `Schema.Trim.pipe(Schema.decodeTo(emptyAsNull(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString)))))` with `emptyAsNull` from `@shivaedev/form/emptyAsNull.ts`. Add `Schema.isGreaterThanOrEqualTo`, `Schema.isLessThanOrEqualTo` or `Schema.isInt` checks to the inner `Schema.FiniteFromString` with `.check(...)` for the old `min`, `max` and `integer` options.
- `@shivaedev/form`: Remove `NumberOptions` from `@shivaedev/form/field.ts`. Express its `min`, `max` and `integer` options as the Schema checks above, and `optional` as `emptyAsNull`.
- `@shivaedev/form`: Remove `list` from `@shivaedev/form/field.ts`. Declare a bounded array with `Schema.Array(item).check(Schema.isMaxLength(max))`, adding `Schema.isMinLength(min)` for a minimum.
- `@shivaedev/form`: Remove `ListOptions` from `@shivaedev/form/field.ts`. Express its `max` and `min` as the `Schema.isMaxLength` and `Schema.isMinLength` checks above.
- `@shivaedev/form`: Remove `numberInput` from `@shivaedev/form/numberInput.ts`. Bind the field to `<input type="text" inputMode="decimal">` with its `name`, `value` and `onBlur`, and an `onInput` or `onChange` handler that passes `event.currentTarget.value` to the field's `onChange`. Keep a text input: a native number input can erase invalid text before the form receives it, so its Schema feedback cannot show.
- `@shivaedev/form`: Remove `useList` from `@shivaedev/form/useList.ts`. Read the array with `useField(form, name)`, pass the whole next array to its `onChange` to add, edit or remove items, and read item feedback with `useAtomValue(form.errorAt([name, index]))`.
- `@shivaedev/github`: `read`, `write` and `graphql` from `@shivaedev/github/read.ts`, `write.ts` and `graphql.ts` are removed; the `GitHub` service's methods are the one way to call GitHub. Replace `read(path, Schema, limit)` with `github.read(path, limit).pipe(Effect.flatMap((response) => response.decode(Schema)))`, and do the same for `github.write(method, path, body, limit)` and `github.graphql(query, variables, options)`. Decode a 204 write with `Schema.Void`.
- `@shivaedev/github`: `withInstallation` from `@shivaedev/github/withInstallation.ts` is removed. Select the client with `(yield* GitHubApp).installation(id, { scope })` and provide it as `GitHub` with `Effect.provideService(effect, GitHub, client)`.
- `@shivaedev/github`: `listPages`, `listBounded`, `decodedPages` and `decodePages` (`decodePages.ts`) no longer take a number as their last argument. Pass `{ responseByteLimit }` instead.
- `@shivaedev/github`: `renderRows`, `renderSections` (`markdownRows.ts`) and their `MarkdownBudgetTooSmall` error are removed. Join rendered rows yourself and bound the body where it is posted.
- `@shivaedev/github`: `parseRepositoryAddress` (`repositoryAddress.ts`) and its `GitHubAddressInvalid` error are removed, with no replacement.
- `@shivaedev/github`: `plainText` and `details` are removed from `markdown.ts`. `tableCell(text)` escapes text the same way, after flattening line endings and protecting pipes.
- `@shivaedev/mcp`: the `@shivaedev/mcp/adapters/bearer.ts` module is gone, with its `bearer` verifier and `JwksSource` type. Call `authenticate(token)` from the result of `betterAuthMcp` instead: it verifies the token like `bearer` did and also resolves the token's current OAuth grant, so a revoked consent, a banned user or a user the sign-in policy refuses returns `Option.none()`. It returns `Option.some({ user })` instead of the token claims, and fails with the same `InvalidTokenClaim` and `AuthUnavailable`. Pass a custom JWKS source as the `jwks` option of `betterAuthMcp`.
- `@shivaedev/react`: `useConnectionStatus` takes no client and reads the connection of the screen it renders in: under `SessionApp`, the session's connection, so a client module's route components and the application's `shell` can show Reconnecting; elsewhere, the client of the nearest `ConnectionProvider`. A call outside both throws while it renders. To migrate, render `<ConnectionProvider client={client}>` with the client returned by `makeClient` where the application provided its own client context, and call `useConnectionStatus()` instead of passing a client. A surface that renders with no connection, such as a preview or a test, also renders inside a `ConnectionProvider`, for example with a fake idle `ActiveClient`.

## 0.53.0 - 2026-12-08

### Changed

- Update `@shivaedev/admin` from 0.31.1 to 0.31.2.
- Update `@shivaedev/agent-codex` from 0.8.2 to 0.8.3.
- Update `@shivaedev/changes` from 0.14.4 to 0.15.0.
- Update `@shivaedev/contract` from 0.63.0 to 0.63.1.
- Update `@shivaedev/discord` from 0.8.0 to 0.8.1.
- Update `@shivaedev/email` from 0.11.0 to 0.11.1.
- Update `@shivaedev/events` from 0.5.2 to 0.5.3.
- Update `@shivaedev/github` from 0.23.0 to 0.23.1.
- Update `@shivaedev/identity` from 0.49.0 to 0.50.0.
- Update `@shivaedev/jobs` from 0.50.0 to 0.51.0.
- Update `@shivaedev/mcp` from 0.13.1 to 0.13.2.
- Update `@shivaedev/rate-limit` from 0.9.3 to 0.9.4.
- Update `@shivaedev/react` from 0.65.0 to 0.66.0.
- Update `@shivaedev/reconciler` from 0.4.0 to 0.4.1.
- Update `@shivaedev/server` from 0.53.0 to 0.53.1.
- Update `@shivaedev/service` from 0.9.3 to 0.10.0.
- Update `@shivaedev/sql` from 0.62.0 to 0.62.1.
- Update `@shivaedev/webhooks` from 0.15.0 to 0.15.1.

### Breaking

- `@shivaedev/changes`: `Channel.open` and the `Frame`, `CommitFrame` and `Outcome` types from `@shivaedev/changes/frame.ts` are removed, along with Promise-driver settlement. Bind a transaction with `within(native)`, or record through `@shivaedev/sql`'s `transact` and `invalidateOnCommit`.
- `@shivaedev/changes`: `Channel.batch` is removed. Group writes in `transact` instead; changes recorded outside a transaction publish at once.
- `@shivaedev/changes`: `ChannelOptions.onPublishFailure` and the `PublishFailure` type from `@shivaedev/changes/publish.ts` are removed. Delete the option: a failed publish is always logged and the committed result stands. Put any retry or escalation in the `publish` function.
- `@shivaedev/changes`: The channel's `BeforeCommit` and `Sink` references are removed. Pass the hook as the `beforeCommit` option and the delivery as `publish`, and replace committed delivery in a scope with `CommittedSink`. The `BeforeCommit` hook type stays.
- `@shivaedev/changes`: `makeFrame` from `@shivaedev/changes/frame.ts` is removed, with no replacement: frames are internal to `within`.
- `@shivaedev/changes`: `contextualFrame` from `@shivaedev/changes/adapters/contextualFrame.ts` is removed, with no replacement: `within` runs the hook and sink on the caller's context itself.
- `@shivaedev/changes`: `makeBuffer(parent)` from `@shivaedev/changes/frame.ts` no longer takes a `kind`, and `Buffer` no longer has one, since every frame is a transaction. Drop the first argument.
- `@shivaedev/changes`: `publisher(name)` from `@shivaedev/changes/publish.ts` no longer takes a failure policy and always logs a failed publish. Drop the second argument.
- `@shivaedev/identity`: `betterAuthMount` no longer takes `clientIp: "railway"`. On Railway, set `AUTH_CLIENT_IP_HEADER=x-real-ip` with `TRUSTED_PROXY=100.64.0.0/10`, as `@shivaedev/deploy`'s `webService` already does; auth then reads `X-Real-IP` and ignores client-sent `X-Forwarded-For`.
- `@shivaedev/identity`: `betterAuthMount` no longer takes `hardening`, so an email change always requires the account's current password. Send `password` with every `change-email` request, as `changeEmail(client)` already does.
- `@shivaedev/identity`: `betterAuthMount` no longer takes `enabledPaths`, so the `provider-only` preset closes all of its endpoints. To keep an endpoint, leave out the preset and close the others in the Better Auth options' `disabledPaths`.
- `@shivaedev/identity`: `requestTracingLayer` no longer takes `header`; request ids are read from `x-request-id`. Send the caller's id in that header.
- `@shivaedev/identity`: `accountData` no longer takes a user reference as its second argument; the coverage check reads the user table from the auth declaration's `user.modelName`. Name the user table there.
- `@shivaedev/identity`: `withHardening` moves from `server/better-auth/adapters/hardening.ts` to `server/better-auth/adapters/withHardening.ts`; import it from the new path. It no longer takes a second argument, and `BetterAuthHardeningOptions` is removed. Call `withHardening(options)`.
- `@shivaedev/identity`: `providerOnlyOptions` from `server/better-auth/adapters/providerOnlyOptions.ts` no longer takes `enabledPaths`. Call `providerOnlyOptions(options)`.
- `@shivaedev/identity`: `mountSettings` from `server/better-auth/mountSettings.ts` no longer takes `clientIp`; it reads `AUTH_CLIENT_IP_HEADER`. Call `mountSettings(options)`.
- `@shivaedev/jobs`: `EnqueueOptions` from `server/enqueueOptions.ts` no longer has `db`, so neither does `ScheduleOptions`. `enqueue` already joins the active SQL transaction: delete the option and enqueue inside `transact` to commit the job with the application's writes.
- `@shivaedev/jobs`: `PgBossOptions` from `server/service.ts` no longer has `clientCacheKey`, and `pgBossLayer` no longer fails with `PgBossClientOptionsError`. Provide one `pgBossLayer` to every jobs Layer of the application's Layer graph; native Layer memoization gives them one client. Delete the key.
- `@shivaedev/jobs`: `PgBossClientOptionsError` is removed from `server/error.ts`. Delete code that catches it.
- `@shivaedev/jobs`: `installPgBossSchema` is removed from `server/schema.ts`. Put `pgBossSchema({ schema })` in the `components` of the application's migrations, or of `makePostgresTestLayer`'s migrations for test templates.
- `@shivaedev/jobs`: `Jobs.layer` no longer accepts `onError`: pg-boss client errors are logged as `{ event: "pg_boss_error", message }` with secrets redacted. Delete the option and read the log instead. `PgBossLayerOptions` and `PgBossDefinition["layer"]` from `server/service.ts` drop their error-handler requirements type parameter; write `PgBossLayerOptions<Registrations>`.
- `@shivaedev/jobs`: `jobModule` from `server/jobModule.ts` drops its third type parameter, the error-handler requirements. Calls that infer it need no edit.
- `@shivaedev/jobs`: `AcquireClientOptions` from `server/lifecycle.ts` no longer has `clientCacheKey`, `AcquiredClient` no longer has `cacheKey` or `reused`, and `ClientEngine.acquire` no longer fails with `PgBossClientOptionsError`. The `PgBoss` service from `server/PgBoss.ts` carries `client`, `schema` and `stop`; drop `reused` where you provide it.
- `@shivaedev/jobs`: `server/adapters/lifecycle.ts` is renamed `server/adapters/clientEngine.ts`, and it no longer exports `StartingClient`. Import `clientEngine` from the new path.
- `@shivaedev/jobs`: `server/adapters/clientErrors.ts` moves to `server/clientErrors.ts`, and `subscribeClientErrors` is removed: `observeClientErrors` sends every client error to its one listener.
- `@shivaedev/jobs`: `server/adapters/clientCache.ts`, `server/adapters/clientErrorReporter.ts` and `server/clientErrorSubscription.ts` are removed with the client cache and `onError`.
- `@shivaedev/jobs`: `registerJobs` from `server/adapters/register.ts` and `registerReleasedJobs` from `server/adapters/registerReleasedJobs.ts` drop their `replaceWorkers` argument, and `pgBossDefinitionLayer` from `server/adapters/pgBossDefinitionLayer.ts` drops its error-handler requirements type parameter.
- `@shivaedev/jobs`: `PgBossClient["send"]` from `server/adapters/client.ts` takes the new `ClientSendOptions`, `EnqueueOptions` plus the per-call `db`, which `ClientUpdateOptions` now extends; `transactionDb` from `server/adapters/transactionDb.ts` is typed `ClientDatabase | undefined`.
- `@shivaedev/service`: Removed the `ServiceRequirements` type and its module `@shivaedev/service/ServiceRequirements.ts`. Annotate an `Effect.fn` generator with `Effect.fn.Return<Success, Failure, Declared | CallerScope>`, naming the declared services directly.
- `@shivaedev/service`: `RequirementRecord` moved from `@shivaedev/service/ServiceRequirements.ts` to `@shivaedev/service/RequirementProof.ts`. Change the import path.
- `@shivaedev/service`: `RequirementsOf` moved from `@shivaedev/service/ServiceRequirements.ts` to `@shivaedev/service/RequirementProof.ts`. Change the import path.

## 0.52.0 - 2026-12-08

### Changed

- Update `@shivaedev/access` from 0.7.4 to 0.7.5.
- Update `@shivaedev/admin` from 0.31.0 to 0.31.1.
- Update `@shivaedev/agent` from 0.5.0 to 0.6.0.
- Update `@shivaedev/agent-claude-code` from 0.9.0 to 0.9.1.
- Update `@shivaedev/agent-codex` from 0.8.1 to 0.8.2.
- Update `@shivaedev/agent-opencode` from 0.7.0 to 0.7.1.
- Update `@shivaedev/agent-pi` from 0.8.1 to 0.8.2.
- Update `@shivaedev/command` from 0.1.0 to 0.2.0.
- Update `@shivaedev/contract` from 0.62.0 to 0.63.0.
- Update `@shivaedev/discord` from 0.7.0 to 0.8.0.
- Update `@shivaedev/email` from 0.10.14 to 0.11.0.
- Update `@shivaedev/environment` from 0.0.0 to 0.1.0.
- Update `@shivaedev/errors` from 0.17.0 to 0.18.0.
- Update `@shivaedev/events` from 0.5.1 to 0.5.2.
- Update `@shivaedev/form` from 0.22.1 to 0.22.2.
- Update `@shivaedev/github` from 0.22.0 to 0.23.0.
- Update `@shivaedev/http` from 0.14.0 to 0.15.0.
- Update `@shivaedev/identity` from 0.48.0 to 0.49.0.
- Update `@shivaedev/jobs` from 0.49.2 to 0.50.0.
- Update `@shivaedev/local-postgres` from 0.17.2 to 0.18.0.
- Update `@shivaedev/mcp` from 0.13.0 to 0.13.1.
- Update `@shivaedev/rate-limit` from 0.9.2 to 0.9.3.
- Update `@shivaedev/react` from 0.64.0 to 0.65.0.
- Update `@shivaedev/server` from 0.52.0 to 0.53.0.
- Update `@shivaedev/sql` from 0.61.0 to 0.62.0.
- Update `@shivaedev/webhooks` from 0.14.5 to 0.15.0.

### Breaking

- `@shivaedev/agent`: `makeRunRegistry` no longer takes `capacity` or `timeToLive`. Delete them; the registry keeps at most 10,000 attempts, evicting the oldest, for 24 hours after each attempt's latest set.
- `@shivaedev/agent`: the `RunRetention` type is gone from `@shivaedev/agent/runRegistry.ts`. Delete its imports.
- `@shivaedev/jobs`: `ScheduleOptions` no longer takes `precision`. Delete `schedule: { precision: "second" }`; pg-boss sends at most one job a minute for a schedule, even when its cron expression has a seconds field.
- `@shivaedev/sql`: `postgresLayer`'s options no longer take `connectRetrySchedule` or `acquireTimeout`. Delete them; the pool does not retry a refused connection, and a checkout has no acquisition deadline, as native `PgPool` does without them.
- `@shivaedev/sql`: `postgresLayer`'s options and `SqlNameTransforms` no longer take `transformJson`. Delete it; a `postgresLayer` client renames columns only, also with name transforms of its own, so the keys inside a `json` or `jsonb` value and a `sql.json(...)` fragment are stored and read back as written. `clientOptions` still sets native PgClient's `transformJson: false`, so `PgClient.layer(clientOptions(...))` keeps those keys too.
- `@shivaedev/server`: `config` on `appHost` and `appDatabase` no longer takes `connectRetrySchedule`, `acquireTimeout` or `transformJson`. Delete them; the fixed values are those of sql's `postgresLayer` above.
- `@shivaedev/react`: `SessionApp` and `sessionRouter` no longer take `signIn`. Delete the `signIn` prop or option and serve the sign-in route at `/sign-in`, where the signed-out redirect sends visitors and where a new session continues to `returnTo`. `useSignOut` already takes no options: delete any `{ signIn }` argument still passed to it.
- `@shivaedev/webhooks`: `webhookReceiptRetention` no longer takes `name`, `cron` or `batchSize`. Delete them; the schedule is always `webhook-receipts-retention`, daily at 04:23 UTC, and it deletes in batches of 1000.
- `@shivaedev/webhooks`: `@shivaedev/webhooks/server/ReceiptBatchSize.ts` is gone with `batchSize`. Delete its imports; no batch size is configurable.
- `@shivaedev/webhooks`: `webhookRoute` no longer takes `receiptsSchema`, `webhookReceiptRetention` no longer takes `schema`, and `webhookReceipts` no longer takes `{ schema }`. Delete them and provide the schema once around the host with `Layer.succeed(WebhookReceiptsSchema, schema)` from `@shivaedev/webhooks/server/WebhookReceiptsSchema.ts`; the component, the route and `webhookReceiptRetention` read it. The component's name is always `webhook-receipts`.
- `@shivaedev/webhooks`: `webhookRoute` no longer takes `maxBodySize`. Delete it; the route reads bodies up to the host's `maxBodySize`.
- `@shivaedev/email`: `defineEmailQueue` requires its third argument, `{ name }`, and no longer falls back to the `transactional-email` queue name. Migrate by passing the queue name: an application that relied on the default passes `{ name: "transactional-email" }` to keep its existing pg-boss queue.
- `@shivaedev/github`: GitHub response Schemas cap their strings, so an answer that decoded before now fails with `Schema.SchemaError` when one of these fields is over its cap:
  - `User`: `login` (39), `type` (32), `avatarUrl` and `htmlUrl` (2048).
  - `Issue`: label names (255), `htmlUrl` and `pullRequest.url` (2048), `createdAt`, `updatedAt` and `closedAt` (32), and its `user`.
  - `PullRequestFile`: `filename` and `previousFilename` (4096), `sha` (64) and `status` (32).
  - `CollaboratorPermission`: `permission` (32), `roleName` (255) and its `user`.
  - `Commit`, `CommitDetail` and `Comparison`: commit author and committer `name` and `email` (1024), commit, parent and tree SHAs (64), their URLs and `htmlUrl` (2048), commit dates (32), and their users and files.
  - `GitTree`: `sha` and entry SHAs (64), entry `path` (4096), entry `mode` (32) and its URLs (2048).
  - `CheckRun`: `name` (1024) and `detailsUrl` (2048).
  - `PullRequestComment`: the author's `login` (39) and `type` (32).
  - `GitHubApp.viewerRepositories`: the account login and repository owner logins (39), repository names (255), repository `htmlUrl` (2048) and the collaborator permission (32).
- `@shivaedev/github`: One over-cap value fails the whole answer or list page. Issue and comment bodies, commit messages, patches and check-run output stay bounded only by the response byte limit. To migrate, handle `Schema.SchemaError` where an over-cap answer should be skipped, for example with `onDecodeError: "skip"` on a list.
- `@shivaedev/server`: `appHost` answers CORS for everything it serves through one middleware, and an application route no longer declares its own. It covers `/rpc`, `/api/auth`, application routes, `fetchRoute` handlers, mounted package routes such as webhooks and host routes such as `/health`. An origin in identity's `trustedOrigins` on `SessionPolicy.origin` receives its exact value with credentials. An origin in `SessionPolicy.nativeOrigins` receives it without credentials, with `set-auth-token` exposed and the browser's cookie removed from the request. Either origin's preflight is answered without running the handler, for `GET`, `HEAD`, `PUT`, `PATCH`, `POST` and `DELETE` and the headers it asks for, so a route registered only for `GET` needs no `OPTIONS` route; `/rpc` and `/api/auth` now answer with that same list instead of `POST` or `GET, POST` and a fixed header list. Any other foreign origin's preflight receives 403, and its actual request reaches the handler with no CORS headers. A route that served public CORS, such as `allowedOrigins: ["*"]`, now answers only those origins, and an existing API mounted at `/rpc` without a group no longer answers foreign preflights itself. `nativeClientOrigins` from `@shivaedev/server/nativeClientOrigins.ts` and `trustedOriginsCors` are removed. To migrate an application route that answered CORS itself:
  1. Delete `HttpMiddleware.cors`, `trustedOriginsCors` and the route's own origin list.
  2. List each browser origin that calls it in identity's `trustedOrigins`, and each bundled client origin in the auth declaration's `nativeOrigins`.
  3. Serve the route through `routes` as a native `HttpRouter` route or with `fetchRoute`; drop any `OPTIONS` registration that existed only for preflight.
- `@shivaedev/identity`: with `nativeOrigins` declared, the mounted auth route admits a request of any method only over loopback or the host's trusted proxy, the transport `/rpc` admits, and refuses any other with 403. It reads the proxy trust from `HostClientAddress`, which `appHost` provides to every application route. A native client that reached `/api/auth` some other way now receives 403; serve the host behind loopback or set its trusted proxy.
- `@shivaedev/identity`: `HostClientAddress` moved from `@shivaedev/server/HostClientAddress.ts` to `@shivaedev/identity/server/HostClientAddress.ts`, so the auth mount reads the host's proxy trust. Change the import path.
- `@shivaedev/http`: `makeApiClient` from `apiClient.ts` replaces `makeReadClient` from `readClient.ts` as the one client for outside JSON APIs. It has two calls: `read(url | request)` asks the API for something and answers with an `Option`, where an HTTP 404 is `Option.none()`; `write(request)` changes something at the API, is never cached and fails on an HTTP 404 like any other status. Replace `get(url)` and `query(request)` with `read`, which now always returns an `Option`, and `send(request)` with `write` for writes and token refreshes or with `read` for a GET.
- `@shivaedev/http`: the `notFound` option is gone, since every `read` answers a 404 with `Option.none()`; drop `notFound: "none"` and keep the `Option` handling, and for a read that used to fail on 404, handle `Option.none()` where it treated the `status` 404 failure.
- `@shivaedev/http`: `cacheFor: Duration` replaces `capacity` and `timeToLive`. The cache holds at most 256 answers; replace `{ capacity, timeToLive }` with `{ cacheFor: timeToLive }`.
- `@shivaedev/http`: `timeout` is optional and defaults to 30 seconds; drop `timeout: "30 seconds"`.
- `@shivaedev/http`: `ReadClient`, `ReadClientError`, `ReadClientFailure` and `ReadClientOptions` are renamed `ApiClient`, `ApiClientError`, `ApiClientFailure` and `ApiClientOptions`, and the failure's tag is `ApiClientError`; update imports and `Effect.catchTag("ReadClientError", …)`.
- `@shivaedev/github`: `exchangeTimeout` from `exchangeTimeout.ts` is removed; use `withinExchangeBudget` from `@shivaedev/http/withinExchangeBudget.ts`, with `DEFAULT_EXCHANGE_BUDGET` for the same thirty seconds.
- `@shivaedev/identity`: `betterAuthMount` reads the Better Auth secret only from `BETTER_AUTH_SECRET`. The declaration's options no longer accept `secret`, and passing it fails to compile. Remove `secret` from `defineAuth({ options })` and set `BETTER_AUTH_SECRET`; a story supplies it through the `ConfigProvider` it gives the mount. Applications that set `BETTER_AUTH_SECRET` change nothing. A function typed over the declaration's options, such as `appAuth<const TOptions extends BetterAuthOptions>(options: TOptions)`, or a value typed as `BetterAuthOptions`, no longer compiles with `defineAuth` or `betterAuthMount`. Constrain it to `Omit<BetterAuthOptions, "secret">` instead.
- `@shivaedev/local-postgres`: `localPostgres` no longer takes `ReadinessOptions`, and the `ReadinessOptions` type is gone. Setup checks readiness up to 30 times, one second apart. Migrate by calling `localPostgres(environment)` without a second argument.
- `@shivaedev/email`: an unset `NODE_ENV`, `staging` and every value other than `development` or `test` now count as a deployment. Previously only `production` did. In a deployment `mailerLayer()` sends through Resend and requires `EMAIL_FROM` and `RESEND_API_KEY` instead of printing messages with their live links to stdout, the log mailer writes only the redacted log record, and `authEmailQueue` requires `PUBLIC_URL` instead of defaulting to `http://127.0.0.1:5173`. `pnpm dev` from `@shivaedev/server` already sets `NODE_ENV=development` and Vitest sets `test`. Set `NODE_ENV=development` for local processes that relied on an unset `NODE_ENV` meaning development, and pass `NODE_ENV=test` to a child process a test starts with its own environment (`extendEnv: false`). `NODE_ENV` is now read only from the process environment: a `ConfigProvider` that sets it no longer changes the answer, so a test that simulated a deployment that way provides `ProcessConfigProvider` from `@shivaedev/environment/deployment.ts` instead.
- `@shivaedev/server`: the host follows the same rule. `makePlatformRuntime` honors `developmentCacheKey` only under `NODE_ENV=development` or `test`, so an unset `NODE_ENV` or `staging` no longer shares cached runtimes; local trace storage stays limited to `NODE_ENV=development`. Set `NODE_ENV` explicitly where a process relied on an unset value to cache its runtime.
- `@shivaedev/email`: `isProduction` from `@shivaedev/email/server/isProduction.ts` is removed; yield `isDeployment` from `@shivaedev/environment/deployment.ts`.
- `@shivaedev/errors`: word outages in `BoundaryWording`. `rpcBoundary` and `rpcBoundaryHandlers` no longer take `unavailable` or `message`, and `infrastructureRejection` is gone, so the boundary alone builds the `ServiceUnavailable` for a retryable failure. Every boundary reads both texts from `BoundaryWording` in its environment when it answers, so an application words its failures once. Code that called `infrastructureRejection` to test a failure calls `isRetryable(failure)` instead. Migrate the wording by moving the texts to `appModules(modules, { wording: { message, unavailable } })`, or, for a hand-written handler Layer, by providing `Layer.succeed(BoundaryWording, { message, unavailable })` to it.
- `@shivaedev/contract`: `defineModule`, `query` and `command` no longer take `unavailable`; the application's `BoundaryWording` words every module's outages. Migrate by moving a module's or operation's text to `appModules(modules, { wording: { unavailable } })`.
- `@shivaedev/react`: `sessionRoot` from `@shivaedev/react/client/sessionRoot.ts` no longer takes `modules` and `signedIn`, so it no longer builds a root for a route tree assembled outside `sessionRouter`. `sessionRouter` builds the root route and hands it the signed-in shell's query. To migrate, drop the two options and add the app's routes through its client modules' `routes(root)`, so `sessionRouter` builds the tree.
- `@shivaedev/sql`: `makeOrderedChildren` from `@shivaedev/sql/makeOrderedChildren.ts` and `ChildOrderError` from `@shivaedev/sql/orderedChildStatements.ts` are removed. Keep a position column on an ordinary repository and write `append`, `move` and `reorder` as native SQL inside `transact`, locking the parent row with `select ... for update`.
- `@shivaedev/sql`: `backfillPostgres` and `BackfillInsideTransaction` from `@shivaedev/sql/backfillPostgres.ts` are removed. Run each batch as its own `transact` that takes `advisoryXactLock`, reads the checkpoint, processes the rows and saves the checkpoint, and loop until a batch processes no rows.
- `@shivaedev/sql`: `deleteGroupsBatched` from `@shivaedev/sql/deleteGroupsBatched.ts` is removed. Delete children and parents with each repository's `delete` or `deleteBatched`, or with native SQL inside `transact`.
- `@shivaedev/sql`: `compositeRecordKey` from `@shivaedev/sql/compositeRecordKey.ts` is removed. A repository read pinned to the full key, such as `findById`, already listens on the key its writes announce; for a hand-built key, use `recordKey(table, compositeId(values))` from `@shivaedev/changes/keys.ts` with the stored values in `idColumn` order.
- `@shivaedev/sql`: `inValues` from `@shivaedev/sql/inValues.ts` is removed. Use native `sql.in(column, values)`, or ``sql`${column} in ${sql.in(values)}` `` for a qualified column; both match nothing for an empty list.
- `@shivaedev/sql`: `Model.Group` from `@shivaedev/sql/Model.ts`, `groupColumns` and `rowMapping` from `@shivaedev/sql/adapters/groupColumns.ts`, and `storageSchema` from `@shivaedev/sql/storageSchema.ts` are removed. Declare one model field per column, and decode rows with the model or field schema directly where you called `storageSchema`.
- `@shivaedev/sql`: Repositories no longer have `insertFromSelect` or `insertFromSelectOrIgnore`, and `InsertFromSelect`, `SelectWrites` and `makeInsertFromSelect` from `@shivaedev/sql/insertFromSelect.ts` are removed. Run `insert into ... select ... from (${yield* repository.select(query).statement}) as source` with native SQL inside `transact`, announcing the copied rows with `invalidateOnCommit`.
- `@shivaedev/sql`: `makeRepository` no longer accepts `conflictWhere`. Target a full unique constraint with `conflictColumns`, or write the partial-index `on conflict (...) where ...` statement with native SQL.
- `@shivaedev/sql`: `encodeGenerated` from `@shivaedev/sql/generatedValues.ts` takes only the model variant, and `makeUpsertDecoder` from `@shivaedev/sql/upsertResult.ts` takes only the model; drop the extra arguments. `InsertMany` takes only the model type parameter, and `ConflictWrites` takes the model and the excluded columns.
- `@shivaedev/sql`: `PositiveRowCount` and `runPurgeBatches` are no longer exported from `@shivaedev/sql/batchedDelete.ts`; use `deleteBatched`.
- `@shivaedev/github`: Token services take their secret one way, a Layer built from an Effect `Config` with the package's default variable. An application whose variable has another name passes a different `Config`.
  - `GitHubToken.fromEnv` → `GitHubToken.layer()`. Another variable: `GitHubToken.layer(Config.option(Config.Redacted("NAME")))`. A fixed token: `GitHubToken.layer(Config.succeed(Option.some(token)))`, anonymous: `Config.succeed(Option.none())`.
  - `GitHubToken.fromEnvOrCli` → `GitHubToken.layerOrCli()`, which takes the same optional `Config`.
  - `githubApp(credentials)` → `githubApp(Config.succeed(credentials))`.
- `@shivaedev/email`: `resendMailerLayer({ apiKey })` → `resendMailerLayer(Config.succeed(apiKey))`. `resendMailerLayer()` still reads `RESEND_API_KEY`; another variable is `resendMailerLayer(Config.Redacted("NAME"))`.
- `@shivaedev/github`: `githubAppFromEnv` → `githubApp()`, which reads the same variables by default.
- `@shivaedev/discord`: `DiscordToken.fromEnv` → `DiscordToken.layer()`, which reads `DISCORD_TOKEN` by default; another variable is `DiscordToken.layer(Config.Redacted("NAME"))`. Provide a fixed token with `DiscordToken.layer(Config.succeed(token))` instead of `Layer.succeed(DiscordToken)(token)`.
- `@shivaedev/errors`: `TransientFailure` is the interface `{ readonly isTransient: true }` instead of the union of `AuthUnavailable`, `ServiceUnavailable` and `TooManyRequests`, and `isTransientFailure` accepts any value carrying that mark instead of instances of those three classes. To make an application's rejection transient, mark the error class instead of listing its tag: `class ReportSyncing extends Schema.TaggedError<ReportSyncing>()("ReportSyncing", { message: Schema.String }) { get isTransient(): true { return true; } }`.
- `@shivaedev/contract`: a query no longer lists `transient` rejection tags, in a declaration or a `run` query, and its wire entry and `clientContract` query carry none; `readsAgain`, `transientRejections` and `@shivaedev/contract/transientRejections.ts` are gone, as is `live`'s `transient` option. Mark the error class instead of listing its tag.
- `@shivaedev/react`: a `queryRoute` failure handler can no longer be `{ retry: true, show }`; mark the error class instead, and the route offers Retry for it.

## 0.51.0 - 2026-12-07

### Added

- depends on `@shivaedev/agent`, `@shivaedev/agent-claude-code`, `@shivaedev/agent-codex`, `@shivaedev/agent-opencode`, `@shivaedev/agent-pi`, `@shivaedev/discord`, `@shivaedev/events`, `@shivaedev/reconciler` and `@shivaedev/supervisor`, so it carries every runtime piece of the framework. An application on platform imports them without listing them; remove any of them from its own dependencies. Platform forwards their provider SDKs `@anthropic-ai/claude-agent-sdk`, `@modelcontextprotocol/sdk` and `@earendil-works/pi-coding-agent` as optional peers.
- depends on `@shivaedev/command`.

### Breaking

- `@shivaedev/admin`: the `Users` module requires identity's `AccountDeletion`. Provide `accountDeletion(AppAuth)` from `@shivaedev/identity/server/better-auth/accountDeletion.ts` in the users registration's `services`; a host whose `Account` registration already provides it needs nothing more. `UsersView` takes a required `deleteUser` prop: pass the page's bound command, `deleteUser={users.delete}`.
- `@shivaedev/identity`: the `AccountDeletion` port gains `erase(user)`, and `UserDirectory` gains `deleteUser`. Another implementation of either port adds them.
- `@shivaedev/agent-opencode`: A second submission of an operation ID this Layer already attempted fails with `ProtocolFailure` "operation already attempted; reconcile instead". Before, a retry was accepted until the first submission was acknowledged. Call `reconcile(operationId)` instead of resubmitting.
- `@shivaedev/agent-claude-code`: A second submission of an operation ID this instance already attempted fails with `ProtocolFailure` "operation already attempted; reconcile instead". Before, it awaited the first submission's acknowledgement. Call `reconcile(operationId)` instead of resubmitting.
- `@shivaedev/agent-claude-code`: A run's event replay and transcript are dropped when the run's scope closes. Afterwards, reads on its receipt fail with `ProtocolFailure` and `inspect` returns missing evidence. Its acknowledgement stays reconcilable for the backend instance's lifetime.
- `@shivaedev/server`: `appHost` now types the `SessionPolicy` its `sessions` Layer provides. A host given no `sessions`, including a loopback host or one without a native RPC group, leaves `SessionPolicy` among its Layer's requirements when an application route reads it, for example through `trustedOriginsCors`. Such a host used to typecheck and then fail the request at runtime. To migrate, pass the application's `sessions` Layer to `appHost`, or drop the route's dependency on `SessionPolicy`.
- `@shivaedev/agent-claude-code`: The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.332 to 0.3.333. Install `@anthropic-ai/claude-agent-sdk@0.3.333`. The SDK now sends MCP servers that Claude Code runs or connects to over stdin by default (`mcpServersDelivery: 'initialize'`), which needs Claude Code 2.1.326 or newer. The tool server this package binds runs in process and is not affected. Application code that starts the SDK itself with such servers and an older Claude Code through `pathToClaudeCodeExecutable` sets `mcpServersDelivery: 'argv'` or updates that Claude Code.
- `@shivaedev/discord`: `DiscordGateway.layer` requires `DiscordRest`, because the gateway reads Discord's session start limit before it identifies. Provide the REST Layer to the gateway: `DiscordGateway.layer.pipe(Layer.provideMerge(layer))`.
- `@shivaedev/server`: `browserErrorRoute(trustedProxy?, options?)` is now `browserErrorRoute(options?)`, and `browserTraceRoute()` takes no argument. Both read the host's proxy trust and client-IP header from `HostClientAddress`. When you compose them yourself, provide it with `Layer.succeed(HostClientAddress, { trustedProxy })` instead of passing the proxy.
- `@shivaedev/mcp`: `mcpStdio` returns the server as an Effect instead of a Layer and writes its logs to stderr for the whole run, including toolkit Layer construction. A Layer that fails at startup logs its failure on stderr and fails with `StdioServerFailed`, so `NodeRuntime.runMain` exits with code 1 and no longer prints the failure on stdout, the JSON-RPC stream. Drop `Layer.launch` and `Effect.provideService(Logger.LogToStderr, true)` from the entry point: `mcpStdio(options).pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain)`.
- `@shivaedev/react`: `useLeaveSession()` now returns `leaving(effect)`, which marks the history entry before `effect` runs and clears the mark if it fails, so a session check that finds the session ended before the request answers still lands on `/` (or on sign-in with nothing to return to when `/` needs a session) even though that ending interrupts the request and a refused request no longer leaves the mark behind. Wrap the request that ends the session instead of calling `leave()` after it answers: `leaving(account.delete.run(input))`.

## 0.50.0 - 2026-12-07

### Changed

- Update `@shivaedev/admin` from 0.30.10 to 0.30.11.
- Update `@shivaedev/email` from 0.10.12 to 0.10.13.
- Update `@shivaedev/form` from 0.21.5 to 0.22.0.
- Update `@shivaedev/github` from 0.20.6 to 0.21.0.
- Update `@shivaedev/http` from 0.12.0 to 0.13.0.
- Update `@shivaedev/identity` from 0.46.0 to 0.47.0.
- Update `@shivaedev/jobs` from 0.49.0 to 0.49.1.
- Update `@shivaedev/mcp` from 0.12.3 to 0.12.4.
- Update `@shivaedev/rate-limit` from 0.9.0 to 0.9.1.
- Update `@shivaedev/react` from 0.62.0 to 0.63.0.
- Update `@shivaedev/server` from 0.50.1 to 0.51.0.
- Update `@shivaedev/sql` from 0.60.0 to 0.60.1.
- Update `@shivaedev/webhooks` from 0.14.3 to 0.14.4.

### Breaking

- `@shivaedev/form`: `useField` and `useFieldAt` bind a `Schema.Redacted` field as its plain value: `value` is the unwrapped input and `onChange` wraps what it receives with `Redacted.make`, keeping the schema's `label`, while the form's state and submission keep the field `Redacted`. To migrate, replace `value={Redacted.value(field.value)}` with `value={field.value}` and `onChange={(event) => field.onChange(Redacted.make(event.target.value))}` with `onChange={(event) => field.onChange(event.target.value)}`.
- `@shivaedev/http`: a 403 response no longer fails as `RemoteHttpError`. Callers that caught `RemoteHttpError` and checked for status 403 should catch `RemoteForbidden` by its tag instead.
- `@shivaedev/react`: `SessionApp`'s `session` no longer treats `undefined` as signed out: `undefined` now means the auth owner has not answered yet, and only `null` means signed out. An app that gated `SessionApp` behind its own "checking your session" screen passes the session through instead and moves the screen into `checking`:

  ```tsx
  const session = useQuery(auth.session.atom);
  <SessionApp {...routing} checking={<p role="status">Checking your session…</p>} session={Option.getOrUndefined(session.data)} />;
  ```

  `session.data` is empty until the first check answers and holds `null` once it answers signed out. An app that passed `undefined` for a signed-out visitor passes `null`.

## 0.49.0 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

### Breaking

- `@shivaedev/react`: `@shivaedev/react/adapters/sessionRecheck.ts` moved to `@shivaedev/react/sessionRecheck.ts`, and its `recheckUnauthorized` returns `void` instead of a `Promise<void>`, because the session recheck it starts is synchronous. Update the import path and drop any `await` on the call.
- `@shivaedev/identity`: The account module's `identity.account.delete` command now takes `{ password: Redacted<string> }`; the JSON on the wire is unchanged. Clients wrap the typed password with `Redacted.make(password)` from `effect` before they send it. A form built with `useCreate(client.delete, ...)` holds the field as a `Redacted<string>`: start it at `Redacted.make("")`, give the input `Redacted.value(field.value)` and call `field.onChange(Redacted.make(event.target.value))`.
- `@shivaedev/identity`: `AccountDeletion.delete` takes a `Redacted<string>` password, and `MachineTokens.resolve`, returned as `machines` by `localOwner`, takes a `Redacted<string>` token. Wrap the value with `Redacted.make` where it arrives. The password and token are unwrapped only where they are verified or hashed. A deletion with a wrong or correct password puts neither value into a span name, attribute or event, or into a log line.
- `@shivaedev/jobs`: `queueSignal` from `@shivaedev/jobs/server/queueSignal.ts` is now an Effect that builds the signal on a replaying `PubSub`, instead of a function that returns one. Replace `queueSignal()` with `yield* queueSignal`, and call `changedUnsafe()` where you called `changed()`: it still publishes synchronously, so it can run inside a library callback. `revision` and `waitForChange` are unchanged.
- `@shivaedev/react`: `useSignOut(action)` takes no options, and a sign-out under `SessionApp` lands on `/` instead of the `signIn` path. Remove the `{ signIn }` argument at each call. Declare a marketing route at `/` for a public page to land on; an app whose `/` needs a session still sends the visitor on to its `signIn` path, with nothing to return to. Outside `SessionApp`, the hook navigates to `/` after a successful sign-out. `SessionApp`'s `signIn` and the router's `redirects.signedOut` keep sending signed-out visitors of signed-in routes to sign-in with `returnTo`, unchanged. An account deletion that navigated to sign-in itself calls `useLeaveSession()` and then its session check instead.
- `@shivaedev/sql`: A missing or malformed `COLUMN_ENCRYPTION_KEY` now dies with `ColumnKeyError` instead of failing with it. The `ColumnKey` service's loading Effect no longer has an error type, and `makeRepository`, `makeOrderedChildren` and `RepositoryBuild` of a model with an encrypted field drop `ColumnKeyError` from their error channel, so an operation that builds such a repository as it runs no longer carries it and `shivaedev-build generate` no longer refuses it for failing with a class that is not a Schema error. Sealing or opening an encrypted field without a valid key also dies with `ColumnKeyError` instead of failing with a `SchemaError`. A host whose models declare an encrypted field still refuses to start without the key, now with the defect. Delete any `Effect.orDie`, `catchTag("ColumnKeyError", ...)` or `ColumnKeyError` in a declared error type around a repository build; code that observed the error, such as a startup test, reads it as a defect with `Effect.catchDefect` and `instanceof ColumnKeyError`. A custom `ColumnKey` layer provides an `Effect<Aead.Key<ColumnKeyAlgorithm>>` that dies rather than fails.

## 0.48.0 - 2026-12-07

### Added

- Platform depends on `@shivaedev/mcp`, so an application's MCP tools come at the version released with every other piece. An application that lists `@shivaedev/mcp` beside platform removes that entry: a separate pin can lag behind platform and load a second copy of `@shivaedev/errors`, whose failure classes then no longer match across the two copies.

## 0.47.0 - 2026-12-07

### Changed

- Update `@shivaedev/admin` from 0.30.7 to 0.30.8.
- Update `@shivaedev/email` from 0.10.9 to 0.10.10.
- Update `@shivaedev/github` from 0.20.5 to 0.20.6.
- Update `@shivaedev/http` from 0.11.0 to 0.12.0.
- Update `@shivaedev/identity` from 0.45.2 to 0.45.3.
- Update `@shivaedev/jobs` from 0.48.0 to 0.48.1.
- Update `@shivaedev/rate-limit` from 0.8.7 to 0.8.8.
- Update `@shivaedev/react` from 0.61.0 to 0.61.1.
- Update `@shivaedev/server` from 0.49.0 to 0.49.1.
- Update `@shivaedev/sql` from 0.58.0 to 0.59.0.
- Update `@shivaedev/webhooks` from 0.14.0 to 0.14.1.

### Breaking

- `@shivaedev/sql`: Building a repository whose model and options disagree now dies with `BucketRegistrationError`, `ServerOnlyKeyError`, `EncryptedKeyError` or `OwnerFieldError` instead of failing with them, so `makeRepository` and `makeOrderedChildren` keep them out of the error channel. An operation that builds a repository as it runs no longer carries them, and `shivaedev-build generate` no longer refuses it for failing with classes that are not Schema errors. The `RepositoryBuildError` type is removed. Delete any wrapper that turned these errors into defects, such as an `Effect.orDie` or a `catchTag` around a repository build; a test that observed one of them reads it as a defect, for example with `Effect.catchDefect` and `instanceof BucketRegistrationError`. A model with an encrypted field still fails with typed `ColumnKeyError` when its column key is missing or malformed.

## 0.46.0 - 2026-12-07

### Changed

- Update `@shivaedev/access` from 0.7.3 to 0.7.4.
- Update `@shivaedev/admin` from 0.30.6 to 0.30.7.
- Update `@shivaedev/contract` from 0.59.4 to 0.60.0.
- Update `@shivaedev/email` from 0.10.8 to 0.10.9.
- Update `@shivaedev/errors` from 0.16.0 to 0.17.0.
- Update `@shivaedev/form` from 0.21.4 to 0.21.5.
- Update `@shivaedev/github` from 0.20.4 to 0.20.5.
- Update `@shivaedev/http` from 0.10.1 to 0.11.0.
- Update `@shivaedev/identity` from 0.45.1 to 0.45.2.
- Update `@shivaedev/jobs` from 0.47.0 to 0.48.0.
- Update `@shivaedev/rate-limit` from 0.8.6 to 0.8.7.
- Update `@shivaedev/react` from 0.60.5 to 0.61.0.
- Update `@shivaedev/server` from 0.48.1 to 0.49.0.
- Update `@shivaedev/webhooks` from 0.13.8 to 0.14.0.

### Breaking

- `@shivaedev/server`: `BROWSER_TRACES_PATH` moved from `@shivaedev/server/browserTraceRoute.ts` to `@shivaedev/contract/browserTraces.ts`. Import it from there.
- `@shivaedev/jobs`: A `key_strict_fifo` queue must declare `key`, because pg-boss rejects its jobs without a `singletonKey`. Migrate by moving the field you passed as `singletonKey` in send options into the definition, such as `key: ["accountId"]`, and dropping the send option. A `key` part encodes its value as `[["accountId","string","…"]]`, so jobs already waiting under a hand-written key do not share it with new ones.
- `@shivaedev/jobs`: `DefineScheduleOptions` moved from `@shivaedev/jobs/server/definition.ts` to `@shivaedev/jobs/server/defineSchedule.ts`, beside `defineSchedule`. Import the type from its new module.
- `@shivaedev/errors`: `RequestRejection` now includes `PayloadTooLarge` and `UnsupportedMediaType`. An exhaustive match over its tags needs cases for both.
- `@shivaedev/server`: `PlatformRuntime.runWithServices(services, evaluate)` is replaced by `withCurrentServices(evaluate)`, an Effect that runs the Promise callback with the calling fiber's services instead of taking a `Context` as a parameter. Provide the overrides to the Effect: replace `runtime.runWithServices(Context.make(Greeting, "request"), evaluate)` with `Effect.runPromise(runtime.withCurrentServices(evaluate).pipe(Effect.provideService(Greeting, "request")))`. Promise code that already holds a `Context` runs `Effect.runPromiseWith(services)(runtime.withCurrentServices(evaluate))`. A nested call started through the runtime's `runPromise` now inherits the outer call's services and replaces only its own overrides; before, it replaced the outer overrides wholesale.
- `@shivaedev/server`: `PlatformRuntime`, `PlatformRuntimeOptions`, `PlatformRuntimeServices` and `PlatformRuntimeBuildError` moved from `@shivaedev/server/platformRuntime.ts` to `@shivaedev/server/adapters/makePlatformRuntime.ts`, beside `makePlatformRuntime`, because the runtime's Promise callback belongs in an adapter. Import them from the new path.
- `@shivaedev/server`: `localTracing` reads `SecureRandom` from Effect's environment for the id of each recorded run. Compose it with `Layer.provide(SecureRandom.layerWebCrypto)` from `effect/crypto`, or `NodeCrypto.layer`. The development configuration of `otlpTracing` still needs nothing extra.
- `@shivaedev/webhooks`: `WebhookEvent.decode` now returns `WebhookMapping<R>`, which is `readonly WebhookJob<R>[] | WebhookIgnored`. Custom `decode` implementations need no change. Code that calls `event.decode(...)` directly and passes the result on as a job list checks `result instanceof WebhookIgnored` first.

## 0.45.0 - 2026-12-07

### Breaking

- The `pg-boss` peer moves from 12.38.2 to 12.40.0. Install `pg-boss@12.40.0`.
- `@shivaedev/jobs`: The `pg-boss` peer moves from 12.38.2 to 12.40.0. Install `pg-boss@12.40.0`. Its schema moves from version 46 to 48: the first deploy runs pg-boss's two migrations, which add a column each to its `schedule` and `queue` tables, and a host in check mode reports the pg-boss component as pending until they run. pg-boss now sends scheduled jobs without its `send-it` worker. `pgBossLayer` no longer accepts `cronWorkerIntervalSeconds`, which does nothing since pg-boss 12.40; remove it from the options. `getQueue` and `getQueues` results gain `paused` and `pausedOn`, so a hand-built `QueueResult` in an application's tests sets `paused: false` and `pausedOn: null`.

## 0.44.0 - 2026-12-07

### Breaking

- The `better-auth` peer moves from 1.7.23 to 1.7.29. Install `better-auth@1.7.29`, and `@better-auth/oauth-provider@1.7.29` where the application uses it.
- `@shivaedev/identity`: The `better-auth` and `@better-auth/oauth-provider` peers move from 1.7.23 to 1.7.29. Install both at 1.7.29. Better Auth 1.7.29 no longer runs `update.after` database hooks when the update matched no row, so an application's `session.update.after` hook given to `betterAuthMount` does not run for a session refresh that loses its row to a sign-out elsewhere; a hook that guarded against a `null` row can drop the guard. A `verification.create.before` or `verification.update.before` hook that returns `false` now stops Better Auth from sending the code or link.
- `@shivaedev/server`: The `better-auth` peer moves from 1.7.23 to 1.7.29. Install `better-auth@1.7.29`.
- `@shivaedev/http`: `@shivaedev/http/nextLink.ts` is removed. Read a next link with Effect's parser instead: `Headers.parseLink(header).find(({ rel }) => rel.includes("next"))?.target`, or `HttpClientResponse.link(response, "next")` from `effect/http` for a URL resolved against the response.

## 0.43.0 - 2026-12-06

### Breaking

- The framework now requires `effect` and every `@effect/*` package at 4.2.0. Upgrade them together. Effect 4.2 moves `effect/Crypto` to `SecureRandom` from `effect/crypto`, `Migrator.fromFileSystem` to `effect/sql/MigratorFileSystem`, and `NodeSocket.layerWebSocketConstructorWS` to `NodeWS.layerWebSocketConstructor` from `@effect/platform-node/NodeWS`. MCP tools whose success schema is a string now answer with one text block and no `structuredContent`, so a client that decodes `structuredContent` reads the text block or the tool wraps its string in a `Schema.Struct`.

## 0.42.3 - 2026-11-22

### Changed

- Update `@shivaedev/admin` from 0.30.2 to 0.30.3.
- Update `@shivaedev/contract` from 0.59.1 to 0.59.2.
- Update `@shivaedev/email` from 0.10.4 to 0.10.5.
- Update `@shivaedev/identity` from 0.44.3 to 0.44.4.
- Update `@shivaedev/react` from 0.60.1 to 0.60.2.
- Update `@shivaedev/server` from 0.47.2 to 0.47.3.

## 0.42.2 - 2026-11-22

### Changed

- Update `@shivaedev/admin` from 0.30.1 to 0.30.2.
- Update `@shivaedev/form` from 0.21.1 to 0.21.2.
- Update `@shivaedev/react` from 0.60.0 to 0.60.1.
- Update `@shivaedev/server` from 0.47.1 to 0.47.2.

## 0.42.1 - 2026-11-22

### Changed

- Update `@shivaedev/admin` from 0.30.0 to 0.30.1.
- Update `@shivaedev/react` from 0.59.6 to 0.60.0.
- Update `@shivaedev/server` from 0.47.0 to 0.47.1.

## 0.42.0 - 2026-11-22

### Changed

- Update `@shivaedev/admin` from 0.29.11 to 0.30.0.
- Update `@shivaedev/email` from 0.10.3 to 0.10.4.
- Update `@shivaedev/identity` from 0.44.2 to 0.44.3.
- Update `@shivaedev/jobs` from 0.45.1 to 0.46.0.
- Update `@shivaedev/rate-limit` from 0.8.2 to 0.8.3.
- Update `@shivaedev/react` from 0.59.5 to 0.59.6.
- Update `@shivaedev/server` from 0.46.5 to 0.47.0.
- Update `@shivaedev/sql` from 0.55.0 to 0.56.0.
- Update `@shivaedev/webhooks` from 0.13.4 to 0.13.5.

### Breaking

- `@shivaedev/server`: `Worker ready to take jobs` now means "this process fetches jobs", not "this process has started". `workerHost` no longer writes it; its jobs Layers do, once their workers fetch. A `workerHost` user sees three differences: with a release, the line comes when the workers first take the release, after the old release's workers have drained, instead of when the host finishes building; a worker host with no queue workers logs no line; and a process whose jobs Layers use two separate clients logs two lines. A deployment check or test kit that waits for the line to learn that a worker process started waits for that drain, or forever when its release never takes the database. To migrate, give the worker process a start signal of its own and wait on that for "started", as the starter's deployment kit now does: `src/test-support/deployApplication.ts` writes `started` to file descriptor 3 once the worker Layer is built, `src/test-support/deployChild.ts` resolves `ready` from it and `takingJobs` from the line, and `src/test-support/deploymentProcesses.ts` waits on `takingJobs` only where a story is about readiness. A generated application takes these files with `create-app update`.
- `@shivaedev/jobs`: `PgBossService` and `PgBossInspectionService` from `@shivaedev/jobs/server/service.ts` and `@shivaedev/jobs/server/inspection.ts` now require `activeJobs`. An object that implements either type itself, such as a test fake, adds `activeJobs: (queue: { name }, options: JobPageOptions) => Effect<JobPage<ActiveJob>, PgBossError | PgBossPayloadError | SchemaError>`. Services built by `makePgBoss` and `PgBossInspection.layer` already provide it.
- `@shivaedev/admin`: `JobsViewClient` from `@shivaedev/admin/client/jobsTypes.ts` now requires a `running` query. A custom client passed to `JobsView` adds `running` taking `{ queue, limit, cursor? }` and returning `{ jobs: readonly JobsRunning[], next: Option<string> }`; the Jobs page contract's bound client already has it.
- `@shivaedev/admin`: `RegisteredQueues` from `@shivaedev/admin/server/RegisteredQueues.ts` now requires `activeJobs(queue, { limit, cursor? })`, returning `JobPage<ActiveJob>` with the same failures as `failedJobs`. An application that provides its own `RegisteredQueues` Layer adds it; `pgBossQueues` already does.

## 0.41.1 - 2026-11-22

### Changed

- Update `@shivaedev/admin` from 0.29.10 to 0.29.11.
- Update `@shivaedev/react` from 0.59.4 to 0.59.5.
- Update `@shivaedev/server` from 0.46.4 to 0.46.5.

## 0.41.0 - 2026-11-21

### Changed

- Update `@shivaedev/access` from 0.7.0 to 0.7.1.
- Update `@shivaedev/admin` from 0.29.9 to 0.29.10.
- Update `@shivaedev/contract` from 0.59.0 to 0.59.1.
- Update `@shivaedev/email` from 0.10.2 to 0.10.3.
- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.
- Update `@shivaedev/form` from 0.21.0 to 0.21.1.
- Update `@shivaedev/github` from 0.20.0 to 0.20.1.
- Update `@shivaedev/http` from 0.9.2 to 0.9.3.
- Update `@shivaedev/identity` from 0.44.1 to 0.44.2.
- Update `@shivaedev/jobs` from 0.45.0 to 0.45.1.
- Update `@shivaedev/rate-limit` from 0.8.1 to 0.8.2.
- Update `@shivaedev/react` from 0.59.3 to 0.59.4.
- Update `@shivaedev/server` from 0.46.3 to 0.46.4.
- Update `@shivaedev/webhooks` from 0.13.3 to 0.13.4.

### Breaking

- `@shivaedev/errors`: a name that an exported Schema class marks in a `GeneratedSuccess` RPC's success is now masked in that RPC's failures sent to the browser, as a model's names are. An application whose RPC returns such a class and whose declared rejection carries a field of the same name now receives that field masked after upgrading, without a code change: `0` for a number, `<redacted>` for a string, `false` for a boolean, and the other shapes as the README's failure-mask paragraph states them. A defined module's `$changes` carries every query's success, so through a module's live updates every query's rejections lose that field. To migrate, rename the rejection's field when the person must see its value.

## 0.40.43 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.8 to 0.29.9.
- Update `@shivaedev/email` from 0.10.1 to 0.10.2.
- Update `@shivaedev/jobs` from 0.44.1 to 0.45.0.
- Update `@shivaedev/server` from 0.46.2 to 0.46.3.
- Update `@shivaedev/webhooks` from 0.13.2 to 0.13.3.

## 0.40.42 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.7 to 0.29.8.
- Update `@shivaedev/contract` from 0.58.0 to 0.59.0.
- Update `@shivaedev/email` from 0.10.0 to 0.10.1.
- Update `@shivaedev/identity` from 0.44.0 to 0.44.1.
- Update `@shivaedev/react` from 0.59.2 to 0.59.3.
- Update `@shivaedev/server` from 0.46.1 to 0.46.2.

## 0.40.41 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.6 to 0.29.7.
- Update `@shivaedev/email` from 0.9.0 to 0.10.0.
- Update `@shivaedev/identity` from 0.43.0 to 0.44.0.
- Update `@shivaedev/react` from 0.59.1 to 0.59.2.
- Update `@shivaedev/server` from 0.46.0 to 0.46.1.

## 0.40.40 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.5 to 0.29.6.
- Update `@shivaedev/email` from 0.8.6 to 0.9.0.
- Update `@shivaedev/github` from 0.19.0 to 0.20.0.
- Update `@shivaedev/identity` from 0.42.0 to 0.43.0.
- Update `@shivaedev/react` from 0.59.0 to 0.59.1.
- Update `@shivaedev/server` from 0.45.0 to 0.46.0.
- Update `@shivaedev/webhooks` from 0.13.1 to 0.13.2.

## 0.40.39 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.4 to 0.29.5.
- Update `@shivaedev/react` from 0.58.1 to 0.59.0.
- Update `@shivaedev/server` from 0.44.2 to 0.45.0.

## 0.40.38 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.3 to 0.29.4.
- Update `@shivaedev/email` from 0.8.5 to 0.8.6.
- Update `@shivaedev/identity` from 0.41.0 to 0.42.0.
- Update `@shivaedev/react` from 0.58.0 to 0.58.1.
- Update `@shivaedev/server` from 0.44.1 to 0.44.2.

## 0.40.37 - 2026-11-21

### Changed

- Update `@shivaedev/server` from 0.44.0 to 0.44.1.

## 0.40.36 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.2 to 0.29.3.
- Update `@shivaedev/email` from 0.8.4 to 0.8.5.
- Update `@shivaedev/identity` from 0.40.0 to 0.41.0.
- Update `@shivaedev/react` from 0.57.1 to 0.58.0.
- Update `@shivaedev/server` from 0.43.0 to 0.44.0.

## 0.40.35 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.1 to 0.29.2.
- Update `@shivaedev/email` from 0.8.3 to 0.8.4.
- Update `@shivaedev/identity` from 0.39.0 to 0.40.0.
- Update `@shivaedev/jobs` from 0.44.0 to 0.44.1.
- Update `@shivaedev/rate-limit` from 0.8.0 to 0.8.1.
- Update `@shivaedev/react` from 0.57.0 to 0.57.1.
- Update `@shivaedev/server` from 0.42.0 to 0.43.0.
- Update `@shivaedev/sql` from 0.54.0 to 0.55.0.
- Update `@shivaedev/webhooks` from 0.13.0 to 0.13.1.

## 0.40.34 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.29.0 to 0.29.1.
- Update `@shivaedev/contract` from 0.57.0 to 0.58.0.
- Update `@shivaedev/email` from 0.8.2 to 0.8.3.
- Update `@shivaedev/github` from 0.18.0 to 0.19.0.
- Update `@shivaedev/identity` from 0.38.3 to 0.39.0.
- Update `@shivaedev/react` from 0.56.0 to 0.57.0.
- Update `@shivaedev/server` from 0.41.2 to 0.42.0.
- Update `@shivaedev/webhooks` from 0.12.7 to 0.13.0.

## 0.40.33 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.28.3 to 0.29.0.
- Update `@shivaedev/contract` from 0.56.0 to 0.57.0.
- Update `@shivaedev/email` from 0.8.1 to 0.8.2.
- Update `@shivaedev/identity` from 0.38.2 to 0.38.3.
- Update `@shivaedev/react` from 0.55.1 to 0.56.0.
- Update `@shivaedev/server` from 0.41.1 to 0.41.2.

## 0.40.32 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.28.2 to 0.28.3.
- Update `@shivaedev/contract` from 0.55.0 to 0.56.0.
- Update `@shivaedev/email` from 0.8.0 to 0.8.1.
- Update `@shivaedev/identity` from 0.38.1 to 0.38.2.
- Update `@shivaedev/react` from 0.55.0 to 0.55.1.
- Update `@shivaedev/server` from 0.41.0 to 0.41.1.

## 0.40.31 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.28.1 to 0.28.2.
- Update `@shivaedev/contract` from 0.54.1 to 0.55.0.
- Update `@shivaedev/email` from 0.7.16 to 0.8.0.
- Update `@shivaedev/identity` from 0.38.0 to 0.38.1.
- Update `@shivaedev/react` from 0.54.1 to 0.55.0.
- Update `@shivaedev/server` from 0.40.0 to 0.41.0.

## 0.40.30 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.28.0 to 0.28.1.
- Update `@shivaedev/contract` from 0.54.0 to 0.54.1.
- Update `@shivaedev/identity` from 0.37.0 to 0.38.0.
- Update `@shivaedev/react` from 0.54.0 to 0.54.1.
- Update `@shivaedev/server` from 0.39.0 to 0.40.0.

## 0.40.29 - 2026-11-21

### Changed

- Update `@shivaedev/admin` from 0.27.3 to 0.28.0.
- Update `@shivaedev/contract` from 0.53.0 to 0.54.0.
- Update `@shivaedev/email` from 0.7.15 to 0.7.16.
- Update `@shivaedev/form` from 0.20.1 to 0.21.0.
- Update `@shivaedev/github` from 0.17.8 to 0.18.0.
- Update `@shivaedev/identity` from 0.36.0 to 0.37.0.
- Update `@shivaedev/jobs` from 0.43.2 to 0.44.0.
- Update `@shivaedev/local-postgres` from 0.16.2 to 0.17.0.
- Update `@shivaedev/rate-limit` from 0.7.0 to 0.8.0.
- Update `@shivaedev/react` from 0.53.0 to 0.54.0.
- Update `@shivaedev/server` from 0.38.3 to 0.39.0.
- Update `@shivaedev/sql` from 0.53.0 to 0.54.0.
- Update `@shivaedev/webhooks` from 0.12.6 to 0.12.7.

## 0.40.28 - 2026-11-20

### Changed

- Update `@shivaedev/access` from 0.6.6 to 0.7.0.
- Update `@shivaedev/admin` from 0.27.2 to 0.27.3.
- Update `@shivaedev/contract` from 0.52.0 to 0.53.0.
- Update `@shivaedev/email` from 0.7.14 to 0.7.15.
- Update `@shivaedev/errors` from 0.14.0 to 0.14.1.
- Update `@shivaedev/form` from 0.20.0 to 0.20.1.
- Update `@shivaedev/github` from 0.17.7 to 0.17.8.
- Update `@shivaedev/http` from 0.9.1 to 0.9.2.
- Update `@shivaedev/identity` from 0.35.0 to 0.36.0.
- Update `@shivaedev/jobs` from 0.43.1 to 0.43.2.
- Update `@shivaedev/rate-limit` from 0.6.15 to 0.7.0.
- Update `@shivaedev/react` from 0.52.0 to 0.53.0.
- Update `@shivaedev/server` from 0.38.2 to 0.38.3.
- Update `@shivaedev/sql` from 0.52.0 to 0.53.0.
- Update `@shivaedev/webhooks` from 0.12.5 to 0.12.6.

## 0.40.27 - 2026-11-20

### Changed

- Update `@shivaedev/admin` from 0.27.1 to 0.27.2.
- Update `@shivaedev/contract` from 0.51.0 to 0.52.0.
- Update `@shivaedev/identity` from 0.34.2 to 0.35.0.
- Update `@shivaedev/react` from 0.51.0 to 0.52.0.
- Update `@shivaedev/server` from 0.38.1 to 0.38.2.

## 0.40.26 - 2026-11-20

### Changed

- Update `@shivaedev/admin` from 0.27.0 to 0.27.1.
- Update `@shivaedev/contract` from 0.50.0 to 0.51.0.
- Update `@shivaedev/github` from 0.17.6 to 0.17.7.
- Update `@shivaedev/identity` from 0.34.1 to 0.34.2.
- Update `@shivaedev/react` from 0.50.0 to 0.51.0.
- Update `@shivaedev/server` from 0.38.0 to 0.38.1.
- Update `@shivaedev/webhooks` from 0.12.4 to 0.12.5.

## 0.40.25 - 2026-11-20

### Changed

- Update `@shivaedev/access` from 0.6.5 to 0.6.6.
- Update `@shivaedev/admin` from 0.26.4 to 0.27.0.
- Update `@shivaedev/contract` from 0.49.0 to 0.50.0.
- Update `@shivaedev/email` from 0.7.13 to 0.7.14.
- Update `@shivaedev/errors` from 0.13.1 to 0.14.0.
- Update `@shivaedev/form` from 0.19.5 to 0.20.0.
- Update `@shivaedev/github` from 0.17.5 to 0.17.6.
- Update `@shivaedev/http` from 0.9.0 to 0.9.1.
- Update `@shivaedev/identity` from 0.34.0 to 0.34.1.
- Update `@shivaedev/jobs` from 0.43.0 to 0.43.1.
- Update `@shivaedev/rate-limit` from 0.6.14 to 0.6.15.
- Update `@shivaedev/react` from 0.49.2 to 0.50.0.
- Update `@shivaedev/server` from 0.37.0 to 0.38.0.
- Update `@shivaedev/sql` from 0.51.0 to 0.52.0.
- Update `@shivaedev/webhooks` from 0.12.3 to 0.12.4.

## 0.40.24 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.40.23 - 2026-11-19

### Changed

- Update `@shivaedev/access` from 0.6.3 to 0.6.4.
- Update `@shivaedev/admin` from 0.26.2 to 0.26.3.
- Update `@shivaedev/changes` from 0.13.0 to 0.14.0.
- Update `@shivaedev/contract` from 0.47.0 to 0.48.0.
- Update `@shivaedev/email` from 0.7.11 to 0.7.12.
- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.
- Update `@shivaedev/form` from 0.19.3 to 0.19.4.
- Update `@shivaedev/github` from 0.17.3 to 0.17.4.
- Update `@shivaedev/identity` from 0.32.3 to 0.33.0.
- Update `@shivaedev/jobs` from 0.42.4 to 0.42.5.
- Update `@shivaedev/rate-limit` from 0.6.12 to 0.6.13.
- Update `@shivaedev/react` from 0.49.0 to 0.49.1.
- Update `@shivaedev/server` from 0.35.1 to 0.36.0.
- Update `@shivaedev/sql` from 0.49.0 to 0.50.0.
- Update `@shivaedev/webhooks` from 0.12.1 to 0.12.2.

## 0.40.22 - 2026-11-18

### Changed

- Update `@shivaedev/admin` from 0.26.1 to 0.26.2.
- Update `@shivaedev/contract` from 0.46.0 to 0.47.0.
- Update `@shivaedev/identity` from 0.32.2 to 0.32.3.
- Update `@shivaedev/react` from 0.48.1 to 0.49.0.
- Update `@shivaedev/server` from 0.35.0 to 0.35.1.

## 0.40.21 - 2026-11-18

### Changed

- Update `@shivaedev/admin` from 0.26.0 to 0.26.1.
- Update `@shivaedev/changes` from 0.12.0 to 0.13.0.
- Update `@shivaedev/contract` from 0.45.0 to 0.46.0.
- Update `@shivaedev/email` from 0.7.10 to 0.7.11.
- Update `@shivaedev/identity` from 0.32.1 to 0.32.2.
- Update `@shivaedev/jobs` from 0.42.3 to 0.42.4.
- Update `@shivaedev/rate-limit` from 0.6.11 to 0.6.12.
- Update `@shivaedev/react` from 0.48.0 to 0.48.1.
- Update `@shivaedev/server` from 0.34.2 to 0.35.0.
- Update `@shivaedev/sql` from 0.48.0 to 0.49.0.
- Update `@shivaedev/webhooks` from 0.12.0 to 0.12.1.

## 0.40.20 - 2026-11-18

### Changed

- Update `@shivaedev/admin` from 0.25.0 to 0.26.0.
- Update `@shivaedev/contract` from 0.44.0 to 0.45.0.
- Update `@shivaedev/email` from 0.7.9 to 0.7.10.
- Update `@shivaedev/identity` from 0.32.0 to 0.32.1.
- Update `@shivaedev/jobs` from 0.42.2 to 0.42.3.
- Update `@shivaedev/rate-limit` from 0.6.10 to 0.6.11.
- Update `@shivaedev/react` from 0.47.3 to 0.48.0.
- Update `@shivaedev/server` from 0.34.1 to 0.34.2.
- Update `@shivaedev/sql` from 0.47.0 to 0.48.0.
- Update `@shivaedev/webhooks` from 0.11.11 to 0.12.0.

## 0.40.19 - 2026-11-11

### Changed

- Update `@shivaedev/admin` from 0.24.3 to 0.25.0.
- Update `@shivaedev/identity` from 0.31.2 to 0.32.0.
- Update `@shivaedev/react` from 0.47.2 to 0.47.3.
- Update `@shivaedev/server` from 0.34.0 to 0.34.1.

## 0.40.18 - 2026-11-11

### Changed

- Update `@shivaedev/access` from 0.6.2 to 0.6.3.
- Update `@shivaedev/admin` from 0.24.2 to 0.24.3.
- Update `@shivaedev/changes` from 0.11.1 to 0.12.0.
- Update `@shivaedev/contract` from 0.43.5 to 0.44.0.
- Update `@shivaedev/email` from 0.7.8 to 0.7.9.
- Update `@shivaedev/errors` from 0.11.0 to 0.12.0.
- Update `@shivaedev/form` from 0.19.2 to 0.19.3.
- Update `@shivaedev/github` from 0.17.2 to 0.17.3.
- Update `@shivaedev/http` from 0.8.1 to 0.8.2.
- Update `@shivaedev/identity` from 0.31.1 to 0.31.2.
- Update `@shivaedev/jobs` from 0.42.1 to 0.42.2.
- Update `@shivaedev/local-postgres` from 0.16.0 to 0.16.1.
- Update `@shivaedev/rate-limit` from 0.6.9 to 0.6.10.
- Update `@shivaedev/react` from 0.47.1 to 0.47.2.
- Update `@shivaedev/server` from 0.33.4 to 0.34.0.
- Update `@shivaedev/service` from 0.9.0 to 0.9.1.
- Update `@shivaedev/sql` from 0.46.4 to 0.47.0.
- Update `@shivaedev/webhooks` from 0.11.10 to 0.11.11.

## 0.40.17 - 2026-11-10

### Changed

- Update `@shivaedev/admin` from 0.24.1 to 0.24.2.
- Update `@shivaedev/contract` from 0.43.4 to 0.43.5.
- Update `@shivaedev/identity` from 0.31.0 to 0.31.1.
- Update `@shivaedev/react` from 0.47.0 to 0.47.1.
- Update `@shivaedev/server` from 0.33.3 to 0.33.4.

## 0.40.16 - 2026-11-08

### Changed

- Update `@shivaedev/access` from 0.6.1 to 0.6.2.
- Update `@shivaedev/admin` from 0.24.0 to 0.24.1.
- Update `@shivaedev/email` from 0.7.7 to 0.7.8.
- Update `@shivaedev/errors` from 0.10.1 to 0.11.0.
- Update `@shivaedev/form` from 0.19.1 to 0.19.2.
- Update `@shivaedev/github` from 0.17.1 to 0.17.2.
- Update `@shivaedev/identity` from 0.30.6 to 0.31.0.
- Update `@shivaedev/jobs` from 0.42.0 to 0.42.1.
- Update `@shivaedev/rate-limit` from 0.6.8 to 0.6.9.
- Update `@shivaedev/react` from 0.46.7 to 0.47.0.
- Update `@shivaedev/server` from 0.33.2 to 0.33.3.
- Update `@shivaedev/webhooks` from 0.11.9 to 0.11.10.

## 0.40.15 - 2026-11-08

### Changed

- Update `@shivaedev/admin` from 0.23.7 to 0.24.0.
- Update `@shivaedev/contract` from 0.43.3 to 0.43.4.
- Update `@shivaedev/email` from 0.7.6 to 0.7.7.
- Update `@shivaedev/github` from 0.17.0 to 0.17.1.
- Update `@shivaedev/identity` from 0.30.5 to 0.30.6.
- Update `@shivaedev/jobs` from 0.41.4 to 0.42.0.
- Update `@shivaedev/rate-limit` from 0.6.7 to 0.6.8.
- Update `@shivaedev/react` from 0.46.6 to 0.46.7.
- Update `@shivaedev/server` from 0.33.1 to 0.33.2.
- Update `@shivaedev/service` from 0.8.2 to 0.9.0.
- Update `@shivaedev/sql` from 0.46.3 to 0.46.4.
- Update `@shivaedev/webhooks` from 0.11.8 to 0.11.9.

## 0.40.14 - 2026-11-08

### Changed

- Update `@shivaedev/admin` from 0.23.6 to 0.23.7.
- Update `@shivaedev/react` from 0.46.5 to 0.46.6.
- Update `@shivaedev/server` from 0.33.0 to 0.33.1.

## 0.40.13 - 2026-11-07

### Changed

- Update `@shivaedev/admin` from 0.23.5 to 0.23.6.
- Update `@shivaedev/contract` from 0.43.2 to 0.43.3.
- Update `@shivaedev/identity` from 0.30.4 to 0.30.5.
- Update `@shivaedev/react` from 0.46.4 to 0.46.5.
- Update `@shivaedev/server` from 0.32.4 to 0.33.0.

## 0.40.12 - 2026-11-07

### Changed

- Update `@shivaedev/admin` from 0.23.4 to 0.23.5.
- Update `@shivaedev/email` from 0.7.5 to 0.7.6.
- Update `@shivaedev/identity` from 0.30.3 to 0.30.4.
- Update `@shivaedev/jobs` from 0.41.3 to 0.41.4.
- Update `@shivaedev/rate-limit` from 0.6.6 to 0.6.7.
- Update `@shivaedev/react` from 0.46.3 to 0.46.4.
- Update `@shivaedev/server` from 0.32.3 to 0.32.4.
- Update `@shivaedev/sql` from 0.46.2 to 0.46.3.
- Update `@shivaedev/webhooks` from 0.11.7 to 0.11.8.

## 0.40.11 - 2026-11-07

### Changed

- Update `@shivaedev/admin` from 0.23.3 to 0.23.4.
- Update `@shivaedev/contract` from 0.43.1 to 0.43.2.
- Update `@shivaedev/email` from 0.7.4 to 0.7.5.
- Update `@shivaedev/github` from 0.16.0 to 0.17.0.
- Update `@shivaedev/identity` from 0.30.2 to 0.30.3.
- Update `@shivaedev/jobs` from 0.41.2 to 0.41.3.
- Update `@shivaedev/rate-limit` from 0.6.5 to 0.6.6.
- Update `@shivaedev/react` from 0.46.2 to 0.46.3.
- Update `@shivaedev/server` from 0.32.2 to 0.32.3.
- Update `@shivaedev/service` from 0.8.1 to 0.8.2.
- Update `@shivaedev/sql` from 0.46.1 to 0.46.2.
- Update `@shivaedev/webhooks` from 0.11.6 to 0.11.7.

## 0.40.10 - 2026-11-07

### Changed

- Update `@shivaedev/github` from 0.15.1 to 0.16.0.
- Update `@shivaedev/server` from 0.32.1 to 0.32.2.
- Update `@shivaedev/webhooks` from 0.11.5 to 0.11.6.

## 0.40.9 - 2026-11-07

### Changed

- Update `@shivaedev/access` from 0.6.0 to 0.6.1.
- Update `@shivaedev/admin` from 0.23.2 to 0.23.3.
- Update `@shivaedev/changes` from 0.11.0 to 0.11.1.
- Update `@shivaedev/contract` from 0.43.0 to 0.43.1.
- Update `@shivaedev/email` from 0.7.3 to 0.7.4.
- Update `@shivaedev/errors` from 0.10.0 to 0.10.1.
- Update `@shivaedev/form` from 0.19.0 to 0.19.1.
- Update `@shivaedev/github` from 0.15.0 to 0.15.1.
- Update `@shivaedev/http` from 0.8.0 to 0.8.1.
- Update `@shivaedev/identity` from 0.30.1 to 0.30.2.
- Update `@shivaedev/jobs` from 0.41.1 to 0.41.2.
- Update `@shivaedev/rate-limit` from 0.6.4 to 0.6.5.
- Update `@shivaedev/react` from 0.46.1 to 0.46.2.
- Update `@shivaedev/server` from 0.32.0 to 0.32.1.
- Update `@shivaedev/service` from 0.8.0 to 0.8.1.
- Update `@shivaedev/sql` from 0.46.0 to 0.46.1.
- Update `@shivaedev/webhooks` from 0.11.4 to 0.11.5.

## 0.40.8 - 2026-11-07

### Changed

- Update `@shivaedev/server` from 0.31.2 to 0.32.0.

## 0.40.7 - 2026-11-07

### Changed

- Update `@shivaedev/local-postgres` from 0.15.0 to 0.16.0.
- Update `@shivaedev/server` from 0.31.1 to 0.31.2.

## 0.40.6 - 2026-11-07

### Changed

- Update `@shivaedev/admin` from 0.23.1 to 0.23.2.
- Update `@shivaedev/email` from 0.7.2 to 0.7.3.
- Update `@shivaedev/identity` from 0.30.0 to 0.30.1.
- Update `@shivaedev/jobs` from 0.41.0 to 0.41.1.
- Update `@shivaedev/rate-limit` from 0.6.3 to 0.6.4.
- Update `@shivaedev/react` from 0.46.0 to 0.46.1.
- Update `@shivaedev/server` from 0.31.0 to 0.31.1.
- Update `@shivaedev/sql` from 0.45.0 to 0.46.0.
- Update `@shivaedev/webhooks` from 0.11.3 to 0.11.4.

## 0.40.5 - 2026-11-06

### Changed

- Update `@shivaedev/admin` from 0.23.0 to 0.23.1.
- Update `@shivaedev/contract` from 0.42.0 to 0.43.0.
- Update `@shivaedev/identity` from 0.29.2 to 0.30.0.
- Update `@shivaedev/react` from 0.45.1 to 0.46.0.
- Update `@shivaedev/server` from 0.30.0 to 0.31.0.

## 0.40.4 - 2026-11-06

### Changed

- Update `@shivaedev/admin` from 0.22.1 to 0.23.0.
- Update `@shivaedev/email` from 0.7.1 to 0.7.2.
- Update `@shivaedev/identity` from 0.29.1 to 0.29.2.
- Update `@shivaedev/jobs` from 0.40.1 to 0.41.0.
- Update `@shivaedev/rate-limit` from 0.6.2 to 0.6.3.
- Update `@shivaedev/react` from 0.45.0 to 0.45.1.
- Update `@shivaedev/server` from 0.29.1 to 0.30.0.
- Update `@shivaedev/sql` from 0.44.0 to 0.45.0.
- Update `@shivaedev/webhooks` from 0.11.2 to 0.11.3.

## 0.40.3 - 2026-11-06

### Changed

- Update `@shivaedev/admin` from 0.22.0 to 0.22.1.
- Update `@shivaedev/contract` from 0.41.0 to 0.42.0.
- Update `@shivaedev/identity` from 0.29.0 to 0.29.1.
- Update `@shivaedev/react` from 0.44.2 to 0.45.0.
- Update `@shivaedev/server` from 0.29.0 to 0.29.1.

## 0.40.2 - 2026-11-06

### Changed

- Update `@shivaedev/admin` from 0.21.1 to 0.22.0.
- Update `@shivaedev/contract` from 0.40.0 to 0.41.0.
- Update `@shivaedev/email` from 0.7.0 to 0.7.1.
- Update `@shivaedev/identity` from 0.28.0 to 0.29.0.
- Update `@shivaedev/jobs` from 0.40.0 to 0.40.1.
- Update `@shivaedev/rate-limit` from 0.6.1 to 0.6.2.
- Update `@shivaedev/react` from 0.44.1 to 0.44.2.
- Update `@shivaedev/server` from 0.28.0 to 0.29.0.
- Update `@shivaedev/sql` from 0.43.0 to 0.44.0.
- Update `@shivaedev/webhooks` from 0.11.1 to 0.11.2.

## 0.40.1 - 2026-11-05

### Changed

- Update `@shivaedev/admin` from 0.21.0 to 0.21.1.
- Update `@shivaedev/contract` from 0.39.0 to 0.40.0.
- Update `@shivaedev/email` from 0.6.0 to 0.7.0.
- Update `@shivaedev/github` from 0.14.0 to 0.15.0.
- Update `@shivaedev/identity` from 0.27.0 to 0.28.0.
- Update `@shivaedev/jobs` from 0.39.0 to 0.40.0.
- Update `@shivaedev/rate-limit` from 0.6.0 to 0.6.1.
- Update `@shivaedev/react` from 0.44.0 to 0.44.1.
- Update `@shivaedev/server` from 0.27.0 to 0.28.0.
- Update `@shivaedev/sql` from 0.42.0 to 0.43.0.
- Update `@shivaedev/webhooks` from 0.11.0 to 0.11.1.

## 0.40.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together. Then migrate the Effect 4.1.0 breaks:
  - `Crypto` from `effect` and `effect/testing/TestCrypto` are gone. Read random bytes and UUIDs from `SecureRandom` and hashes from `Digest` in `effect/crypto` (`random.randomBytes(n)`, `random.uuidV4()`, `digest.digestHex(Digest.sha256, bytes)`); these no longer fail, so drop their `Effect.orDie`.
  - `NodeServices.layer` no longer provides crypto. Add `NodeCrypto.layer` (every `effect/crypto` service) or `NodeCrypto.layerSecureRandom` from `@effect/platform-node`.
  - `NodeSocket.layerWebSocketConstructorWS` and `NodeSocket.NodeWS` moved to `@effect/platform-node/NodeWS` as `layerWebSocketConstructor` and the module itself. `NodeSocket.layerWebSocketConstructor` and `NodeSocket.layerWebSocket` now always use Node's global WebSocket, so a client that needs `ws`, such as one on a `ws+unix://` URL, uses `Socket.layerWebSocket(url).pipe(Layer.provide(NodeWS.layerWebSocketConstructor))`.
  - `Migrator.fromFileSystem` moved to `fromFileSystem` in `effect/sql/MigratorFileSystem`.
  - `sql.insert` and `sql.updateValues` take a non-empty array; narrow with `Array.isReadonlyArrayNonEmpty` first.
  - A hand-built `PgClient.PgClient` needs `poolStats`, and `ChildProcess` command `args` may hold `Redacted` values.
  - Effect's `effect/crypto` declarations name the Web Crypto types `CryptoKey` and `JsonWebKey`. A project that type-checks library declarations (`skipLibCheck: false`) needs `DOM` in its `lib`.

## 0.39.2 - 2026-11-05

### Changed

- Update `@shivaedev/admin` from 0.20.4 to 0.20.5.
- Update `@shivaedev/contract` from 0.37.0 to 0.38.0.
- Update `@shivaedev/email` from 0.4.4 to 0.5.0.
- Update `@shivaedev/identity` from 0.26.2 to 0.26.3.
- Update `@shivaedev/jobs` from 0.37.1 to 0.38.0.
- Update `@shivaedev/react` from 0.42.0 to 0.43.0.
- Update `@shivaedev/server` from 0.26.0 to 0.26.1.
- Update `@shivaedev/webhooks` from 0.9.0 to 0.10.0.

## 0.39.1 - 2026-11-05

### Fixed

- Stop declaring Vitest and Effect’s Vitest adapter as runtime peers.

## 0.39.0 - 2026-11-04

### Breaking

- `@shivaedev/work-board`, `@shivaedev/work-fleet` and the Work Board plugin (`@shivaedev/work-board-plugin`) moved to [ShivaeDev/work-apps](https://github.com/ShivaeDev/work-apps), which maintains them under the same npm names, executables and import paths. Their consumers keep their dependencies and change no code; report issues and send changes to that repository. Plugin installs through `--marketplace ShivaeDev/platform` keep working and build the plugin from that repository.

## 0.38.11 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.38.10 - 2026-11-04

### Changed

- Update `@shivaedev/admin` from 0.20.0 to 0.20.1.
- Update `@shivaedev/email` from 0.4.0 to 0.4.1.
- Update `@shivaedev/form` from 0.16.0 to 0.17.0.
- Update `@shivaedev/identity` from 0.24.0 to 0.25.0.
- Update `@shivaedev/jobs` from 0.35.0 to 0.35.1.
- Update `@shivaedev/local-postgres` from 0.13.0 to 0.14.0.
- Update `@shivaedev/rate-limit` from 0.4.0 to 0.5.0.
- Update `@shivaedev/react` from 0.40.0 to 0.41.0.
- Update `@shivaedev/server` from 0.24.0 to 0.24.1.
- Update `@shivaedev/sql` from 0.37.0 to 0.38.0.
- Update `@shivaedev/webhooks` from 0.8.0 to 0.8.1.

## 0.38.9 - 2026-11-04

### Changed

- Update `@shivaedev/access` from 0.4.2 to 0.5.0.
- Update `@shivaedev/admin` from 0.19.5 to 0.20.0.
- Update `@shivaedev/changes` from 0.9.0 to 0.10.0.
- Update `@shivaedev/contract` from 0.35.0 to 0.36.0.
- Update `@shivaedev/email` from 0.3.2 to 0.4.0.
- Update `@shivaedev/errors` from 0.8.0 to 0.9.0.
- Update `@shivaedev/form` from 0.15.0 to 0.16.0.
- Update `@shivaedev/github` from 0.11.2 to 0.12.0.
- Update `@shivaedev/http` from 0.5.0 to 0.6.0.
- Update `@shivaedev/identity` from 0.23.1 to 0.24.0.
- Update `@shivaedev/jobs` from 0.34.0 to 0.35.0.
- Update `@shivaedev/local-postgres` from 0.12.0 to 0.13.0.
- Update `@shivaedev/rate-limit` from 0.3.3 to 0.4.0.
- Update `@shivaedev/react` from 0.39.0 to 0.40.0.
- Update `@shivaedev/server` from 0.23.0 to 0.24.0.
- Update `@shivaedev/service` from 0.6.2 to 0.7.0.
- Update `@shivaedev/sql` from 0.36.1 to 0.37.0.
- Update `@shivaedev/types` from 0.3.0 to 0.4.0.
- Update `@shivaedev/webhooks` from 0.7.0 to 0.8.0.

## 0.38.8 - 2026-11-04

### Changed

- Update `@shivaedev/admin` from 0.19.4 to 0.19.5.
- Update `@shivaedev/contract` from 0.34.0 to 0.35.0.
- Update `@shivaedev/identity` from 0.23.0 to 0.23.1.
- Update `@shivaedev/react` from 0.38.1 to 0.39.0.
- Update `@shivaedev/server` from 0.22.0 to 0.23.0.

## 0.38.7 - 2026-11-04

### Changed

- Update `@shivaedev/access` from 0.4.1 to 0.4.2.
- Update `@shivaedev/admin` from 0.19.3 to 0.19.4.
- Update `@shivaedev/contract` from 0.33.1 to 0.34.0.
- Update `@shivaedev/email` from 0.3.1 to 0.3.2.
- Update `@shivaedev/errors` from 0.7.0 to 0.8.0.
- Update `@shivaedev/form` from 0.14.0 to 0.15.0.
- Update `@shivaedev/github` from 0.11.1 to 0.11.2.
- Update `@shivaedev/identity` from 0.22.1 to 0.23.0.
- Update `@shivaedev/jobs` from 0.33.0 to 0.34.0.
- Update `@shivaedev/rate-limit` from 0.3.2 to 0.3.3.
- Update `@shivaedev/react` from 0.38.0 to 0.38.1.
- Update `@shivaedev/server` from 0.21.0 to 0.22.0.
- Update `@shivaedev/service` from 0.6.1 to 0.6.2.
- Update `@shivaedev/sql` from 0.36.0 to 0.36.1.
- Update `@shivaedev/webhooks` from 0.6.1 to 0.7.0.

## 0.38.6 - 2026-11-03

### Changed

- Update `@shivaedev/admin` from 0.19.2 to 0.19.3.
- Update `@shivaedev/contract` from 0.33.0 to 0.33.1.
- Update `@shivaedev/email` from 0.3.0 to 0.3.1.
- Update `@shivaedev/identity` from 0.22.0 to 0.22.1.
- Update `@shivaedev/jobs` from 0.32.0 to 0.33.0.
- Update `@shivaedev/rate-limit` from 0.3.1 to 0.3.2.
- Update `@shivaedev/react` from 0.37.0 to 0.38.0.
- Update `@shivaedev/server` from 0.20.2 to 0.21.0.
- Update `@shivaedev/sql` from 0.35.0 to 0.36.0.
- Update `@shivaedev/webhooks` from 0.6.0 to 0.6.1.

## 0.38.5 - 2026-11-03

### Changed

- Update `@shivaedev/admin` from 0.19.1 to 0.19.2.
- Update `@shivaedev/form` from 0.13.1 to 0.14.0.
- Update `@shivaedev/identity` from 0.21.0 to 0.22.0.
- Update `@shivaedev/local-postgres` from 0.11.0 to 0.12.0.
- Update `@shivaedev/react` from 0.36.0 to 0.37.0.
- Update `@shivaedev/server` from 0.20.1 to 0.20.2.

## 0.38.4 - 2026-11-03

### Changed

- Update `@shivaedev/access` from 0.4.0 to 0.4.1.
- Update `@shivaedev/admin` from 0.19.0 to 0.19.1.
- Update `@shivaedev/contract` from 0.32.0 to 0.33.0.
- Update `@shivaedev/email` from 0.2.0 to 0.3.0.
- Update `@shivaedev/errors` from 0.6.0 to 0.7.0.
- Update `@shivaedev/form` from 0.13.0 to 0.13.1.
- Update `@shivaedev/github` from 0.11.0 to 0.11.1.
- Update `@shivaedev/identity` from 0.20.0 to 0.21.0.
- Update `@shivaedev/jobs` from 0.31.0 to 0.32.0.
- Update `@shivaedev/rate-limit` from 0.3.0 to 0.3.1.
- Update `@shivaedev/react` from 0.35.0 to 0.36.0.
- Update `@shivaedev/server` from 0.20.0 to 0.20.1.
- Update `@shivaedev/sql` from 0.34.0 to 0.35.0.
- Update `@shivaedev/webhooks` from 0.5.0 to 0.6.0.

## 0.38.3 - 2026-11-03

### Changed

- Update `@shivaedev/access` from 0.3.6 to 0.4.0.
- Update `@shivaedev/admin` from 0.18.1 to 0.19.0.
- Update `@shivaedev/changes` from 0.8.0 to 0.9.0.
- Update `@shivaedev/contract` from 0.31.0 to 0.32.0.
- Update `@shivaedev/email` from 0.1.2 to 0.2.0.
- Update `@shivaedev/errors` from 0.5.0 to 0.6.0.
- Update `@shivaedev/form` from 0.12.0 to 0.13.0.
- Update `@shivaedev/github` from 0.10.0 to 0.11.0.
- Update `@shivaedev/http` from 0.4.0 to 0.5.0.
- Update `@shivaedev/identity` from 0.19.0 to 0.20.0.
- Update `@shivaedev/jobs` from 0.30.0 to 0.31.0.
- Update `@shivaedev/local-postgres` from 0.10.0 to 0.11.0.
- Update `@shivaedev/rate-limit` from 0.2.1 to 0.3.0.
- Update `@shivaedev/react` from 0.34.0 to 0.35.0.
- Update `@shivaedev/server` from 0.19.0 to 0.20.0.
- Update `@shivaedev/sql` from 0.33.0 to 0.34.0.
- Update `@shivaedev/webhooks` from 0.4.1 to 0.5.0.

## 0.38.2 - 2026-11-02

### Changed

- Update `@shivaedev/admin` from 0.18.0 to 0.18.1.
- Update `@shivaedev/changes` from 0.7.0 to 0.8.0.
- Update `@shivaedev/contract` from 0.30.2 to 0.31.0.
- Update `@shivaedev/email` from 0.1.1 to 0.1.2.
- Update `@shivaedev/form` from 0.11.0 to 0.12.0.
- Update `@shivaedev/github` from 0.9.0 to 0.10.0.
- Update `@shivaedev/identity` from 0.18.0 to 0.19.0.
- Update `@shivaedev/jobs` from 0.29.2 to 0.30.0.
- Update `@shivaedev/local-postgres` from 0.9.0 to 0.10.0.
- Update `@shivaedev/rate-limit` from 0.2.0 to 0.2.1.
- Update `@shivaedev/react` from 0.33.0 to 0.34.0.
- Update `@shivaedev/server` from 0.18.0 to 0.19.0.
- Update `@shivaedev/sql` from 0.32.0 to 0.33.0.
- Update `@shivaedev/webhooks` from 0.4.0 to 0.4.1.

## 0.38.1 - 2026-11-02

### Changed

- Update `@shivaedev/access` from 0.3.5 to 0.3.6.
- Update `@shivaedev/admin` from 0.17.0 to 0.18.0.
- Update `@shivaedev/changes` from 0.6.0 to 0.7.0.
- Update `@shivaedev/contract` from 0.30.1 to 0.30.2.
- Update `@shivaedev/email` from 0.1.0 to 0.1.1.
- Update `@shivaedev/errors` from 0.4.1 to 0.5.0.
- Update `@shivaedev/form` from 0.10.0 to 0.11.0.
- Update `@shivaedev/github` from 0.8.6 to 0.9.0.
- Update `@shivaedev/http` from 0.3.1 to 0.4.0.
- Update `@shivaedev/identity` from 0.17.0 to 0.18.0.
- Update `@shivaedev/jobs` from 0.29.1 to 0.29.2.
- Update `@shivaedev/local-postgres` from 0.8.0 to 0.9.0.
- Update `@shivaedev/rate-limit` from 0.1.0 to 0.2.0.
- Update `@shivaedev/react` from 0.32.0 to 0.33.0.
- Update `@shivaedev/server` from 0.17.0 to 0.18.0.
- Update `@shivaedev/service` from 0.6.0 to 0.6.1.
- Update `@shivaedev/sql` from 0.31.0 to 0.32.0.
- Update `@shivaedev/webhooks` from 0.3.11 to 0.4.0.

## 0.38.0 - 2026-11-01

### Added

- Admit per-key budgets through `@shivaedev/rate-limit`, with an Effect-clock memory store, a PostgreSQL adapter, and typed `TooManyRequests` carrying a retry time.
- Include rate limiting in Platform and demonstrate a per-user note creation budget in generated applications.
- Send transactional email through a Resend-backed Mailer or development log, with typed message queues, job-id idempotency, backoff and provider-timed rate-limit retries.
- Read delivered messages and one-time links through a fake Resend inbox in stories.
- Include the email package in Platform for applications, including the starter's queued authentication emails.

## 0.37.6 - 2026-11-01

### Changed

- Update `@shivaedev/access` from 0.3.4 to 0.3.5.
- Update `@shivaedev/admin` from 0.16.2 to 0.16.3.
- Update `@shivaedev/contract` from 0.30.0 to 0.30.1.
- Update `@shivaedev/errors` from 0.4.0 to 0.4.1.
- Update `@shivaedev/github` from 0.8.4 to 0.8.5.
- Update `@shivaedev/identity` from 0.15.0 to 0.16.0.
- Update `@shivaedev/jobs` from 0.28.3 to 0.29.0.
- Update `@shivaedev/react` from 0.31.0 to 0.31.1.
- Update `@shivaedev/server` from 0.16.0 to 0.16.1.
- Update `@shivaedev/webhooks` from 0.3.9 to 0.3.10.

## 0.37.5 - 2026-11-01

### Changed

- Update `@shivaedev/admin` from 0.16.1 to 0.16.2.
- Update `@shivaedev/identity` from 0.14.0 to 0.15.0.
- Update `@shivaedev/jobs` from 0.28.2 to 0.28.3.
- Update `@shivaedev/react` from 0.30.1 to 0.31.0.
- Update `@shivaedev/server` from 0.15.0 to 0.16.0.
- Update `@shivaedev/sql` from 0.29.0 to 0.30.0.
- Update `@shivaedev/webhooks` from 0.3.8 to 0.3.9.

## 0.37.4 - 2026-10-31

### Changed

- Update `@shivaedev/admin` from 0.16.0 to 0.16.1.
- Update `@shivaedev/identity` from 0.13.0 to 0.14.0.
- Update `@shivaedev/jobs` from 0.28.1 to 0.28.2.
- Update `@shivaedev/server` from 0.14.0 to 0.15.0.
- Update `@shivaedev/sql` from 0.28.0 to 0.29.0.
- Update `@shivaedev/webhooks` from 0.3.7 to 0.3.8.

## 0.37.3 - 2026-10-31

### Changed

- Update `@shivaedev/access` from 0.3.3 to 0.3.4.
- Update `@shivaedev/admin` from 0.15.0 to 0.16.0.
- Update `@shivaedev/contract` from 0.29.0 to 0.30.0.
- Update `@shivaedev/errors` from 0.3.0 to 0.4.0.
- Update `@shivaedev/github` from 0.8.3 to 0.8.4.
- Update `@shivaedev/identity` from 0.12.0 to 0.13.0.
- Update `@shivaedev/jobs` from 0.28.0 to 0.28.1.
- Update `@shivaedev/react` from 0.30.0 to 0.30.1.
- Update `@shivaedev/server` from 0.13.0 to 0.14.0.
- Update `@shivaedev/webhooks` from 0.3.6 to 0.3.7.

## 0.37.2 - 2026-10-31

### Changed

- Update `@shivaedev/admin` from 0.14.0 to 0.15.0.
- Update `@shivaedev/identity` from 0.11.1 to 0.12.0.
- Update `@shivaedev/jobs` from 0.27.0 to 0.28.0.
- Update `@shivaedev/react` from 0.29.0 to 0.30.0.
- Update `@shivaedev/server` from 0.12.0 to 0.13.0.
- Update `@shivaedev/sql` from 0.27.0 to 0.28.0.
- Update `@shivaedev/webhooks` from 0.3.5 to 0.3.6.

## 0.37.1 - 2026-10-31

### Changed

- Update `@shivaedev/access` from 0.3.2 to 0.3.3.
- Update `@shivaedev/admin` from 0.13.0 to 0.14.0.
- Update `@shivaedev/contract` from 0.28.0 to 0.29.0.
- Update `@shivaedev/errors` from 0.2.0 to 0.3.0.
- Update `@shivaedev/form` from 0.9.0 to 0.10.0.
- Update `@shivaedev/github` from 0.8.2 to 0.8.3.
- Update `@shivaedev/identity` from 0.11.0 to 0.11.1.
- Update `@shivaedev/jobs` from 0.26.0 to 0.27.0.
- Update `@shivaedev/react` from 0.28.0 to 0.29.0.
- Update `@shivaedev/server` from 0.11.0 to 0.12.0.
- Update `@shivaedev/webhooks` from 0.3.4 to 0.3.5.

## 0.37.0 - 2026-10-31

### Changed

- Server and the platform dependency shell no longer declare `pg` as an optional peer; its PostgreSQL integration uses the native pool from sql.

### Breaking

- Replace `authDatabase(url, { max, application_name })` from identity's `server/better-auth/mount.ts` with `yield* betterAuthDatabase()` from `server/better-auth/adapters/database.ts`, inside the application's SQL environment. Pass the result as Better Auth's `database`. Use sql's `postgresLayer` for standalone processes; database-backed `appHost` exposes the client inside its `application` Effect. Move connection settings to `maxConnections` and `applicationName` on that SQL Layer. Auth now shares its connection budget and lifecycle; remove direct `pg` dependencies when no longer used.
- Replace `authTestDatabase(pool)` with `yield* authTestDatabase` in identity test fixtures, provided with the application's `SqlClient`.
- When applying the generated starter update, replace `poolSizes.auth` with the shared `poolSizes.sql` budget. Auth migrations use the application SQL environment; remove custom `AuthMigrationDatabase` providers.

## 0.36.14 - 2026-10-31

### Changed

- Update `@shivaedev/admin` from 0.12.2 to 0.12.3.
- Update `@shivaedev/contract` from 0.26.0 to 0.27.0.
- Update `@shivaedev/identity` from 0.10.0 to 0.10.1.
- Update `@shivaedev/jobs` from 0.24.0 to 0.25.0.
- Update `@shivaedev/local-postgres` from 0.7.0 to 0.8.0.
- Update `@shivaedev/react` from 0.26.0 to 0.27.0.
- Update `@shivaedev/server` from 0.9.3 to 0.10.0.
- Update `@shivaedev/webhooks` from 0.3.2 to 0.3.3.

## 0.36.13 - 2026-10-31

### Changed

- Update `@shivaedev/access` from 0.3.0 to 0.3.1.
- Update `@shivaedev/admin` from 0.12.1 to 0.12.2.
- Update `@shivaedev/contract` from 0.25.0 to 0.26.0.
- Update `@shivaedev/errors` from 0.1.2 to 0.1.3.
- Update `@shivaedev/github` from 0.8.0 to 0.8.1.
- Update `@shivaedev/http` from 0.3.0 to 0.3.1.
- Update `@shivaedev/identity` from 0.9.1 to 0.10.0.
- Update `@shivaedev/jobs` from 0.23.2 to 0.24.0.
- Update `@shivaedev/react` from 0.25.0 to 0.26.0.
- Update `@shivaedev/server` from 0.9.2 to 0.9.3.
- Update `@shivaedev/webhooks` from 0.3.1 to 0.3.2.

## 0.36.12 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.36.11 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.36.10 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.36.9 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.36.8 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.36.7 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.36.6 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.36.5 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.36.4 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.36.3 - 2026-10-29

### Changed

- Release with updated workspace dependencies.

## 0.36.2 - 2026-10-29

### Changed

- Release with updated workspace dependencies.

## 0.36.1 - 2026-10-28

### Changed

- Release with updated workspace dependencies.

## 0.36.0 - 2026-10-27

### Added

- Include webhooks as the package that receives signed webhooks.

## 0.35.0 - 2026-10-27

### Breaking

- Remove `@shivaedev/effect-prisma`, the Prisma Next integration. Applications on Prisma stay on its last published version; the native path is `@shivaedev/sql` repositories over Effect SQL.
- Remove `@shivaedev/effect-changes-prisma`, the Prisma Classic change recorder. Applications on Prisma stay on its last published version; the native path is `@shivaedev/changes` bound through `@shivaedev/sql`.
- Remove `@shivaedev/effect-trpc`, the tRPC integration. Applications on tRPC stay on its last published version; the native path is Effect RPC declared through `@shivaedev/contract`.
- Remove Platform's Prisma and tRPC adapters: `server/better-auth/adapter.ts` (`effectPrismaAdapter`) and `server/testing/makePlatformIt.ts` with its types. Better Auth runs on its own `pg` pool through `server/better-auth/mount.ts`, and tests use `@shivaedev/test-story` kits.
- Move `http-client/*` to `@shivaedev/http`: import `body.ts`, `errors.ts`, `filterStatus.ts`, `nextLink.ts`, `paginate.ts` and `parseRetryAfter.ts` from `@shivaedev/http/...`.
- Move `server/boundedBody.ts` to `@shivaedev/http/server/boundedBody.ts`.
- Move `server/rpc-server/sensitive.ts`, `server/rpc-server/redact.ts` and `server/rpc-server/redactCause.ts` to `@shivaedev/errors/sensitive.ts`, `@shivaedev/errors/redact.ts` and `@shivaedev/errors/redactCause.ts`, and `server/rpc-server/boundary.ts` to `@shivaedev/errors/boundary.ts`.
- Move request identity to `@shivaedev/identity`: `rpc/identity.ts`, `rpc/middleware.ts` and `rpc/permission.ts` become `@shivaedev/identity/identity.ts`, `@shivaedev/identity/middleware.ts` and `@shivaedev/identity/permission.ts`; `server/rpc-server/{session,sessionKeys,sessionProfile,revalidateStream,origin,local,transportHeaders,trustedProxy,trustedProxyRanges,proxyRanges,permissions,resolveRole,tracing}.ts` become `@shivaedev/identity/server/<name>.ts`; `server/rpc-server/adapters/betterAuthSessions.ts` becomes `@shivaedev/identity/server/adapters/betterAuthSessions.ts`; `server/commandChanges.ts` becomes `@shivaedev/identity/server/commandChanges.ts`; and every `server/better-auth/` module except `users.ts` becomes `@shivaedev/identity/server/better-auth/<name>.ts`. The service and middleware ids change from `@shivaedev/platform/rpc/<Name>` to `@shivaedev/identity/<Name>`.
- Move app-user management to `@shivaedev/admin`: `rpc/userRoles.ts` becomes `@shivaedev/admin/users/roles.ts` and `server/better-auth/users.ts` becomes `@shivaedev/admin/server/users.ts`.
- Move the application host to `@shivaedev/server`: every remaining `server/<path>.ts` module becomes `@shivaedev/server/<path>.ts`, for example `@shivaedev/server/appHost.ts`, `@shivaedev/server/rpc-server/publicConfigLayer.ts` and `@shivaedev/server/runtime/makePlatform.ts`. The `AppChanges` and `RedactionPolicy` ids change from `@shivaedev/platform/<Name>` to `@shivaedev/server/<Name>`.
- Move `rpc/publicConfig.ts` to `@shivaedev/contract/publicConfig.ts`.
- Platform becomes a dependency shell without modules. It depends on `@shivaedev/access`, `admin`, `changes`, `contract`, `errors`, `form`, `github`, `http`, `identity`, `jobs`, `local-postgres`, `react`, `server`, `service`, `sql` and `types` at the versions released together and forwards their peers as optional peers. Import each module from the piece that owns it, by its own name.
- Applications set up on platform: keep `@shivaedev/platform` in `dependencies`, remove the direct entries for the pieces it brings, take `@shivaedev/test-story` and `@shivaedev/quality` as development dependencies with no `@shivaedev/test` beside them, and add `publicHoistPattern: ["@shivaedev/*"]` to `pnpm-workspace.yaml` so the pieces resolve. Quality's `manifests/application` checks this setup. Libraries and published tools never depend on platform; they declare each piece directly.
- Renamed packages: `effect-service` is `@shivaedev/service`, `effect-sql` is `@shivaedev/sql`, `effect-changes` is `@shivaedev/changes`, `effect-contract` is `@shivaedev/contract`, `effect-react` is `@shivaedev/react`, `effect-form` is `@shivaedev/form`, `effect-pg-boss` is `@shivaedev/jobs`, `effect-github` is `@shivaedev/github`, `effect-test` is `@shivaedev/test`, `effect-test-sql` is `@shivaedev/test-sql` and `changesets` is `@shivaedev/releases`. Replace the old package prefix in every import, for example `@shivaedev/effect-sql/repository.ts` becomes `@shivaedev/sql/repository.ts`.

## 0.34.0 - 2026-10-26

### Added

- Access role sets resolve stored role strings into their decoded role and declared permissions.
- Platform resolves application roles per request, exposes grants to handlers and the client session, and enforces declared permissions on RPCs and HTTP routes.

### Breaking

- Platform removes `requireAdmin`, `hasRole`, `AuthenticatedAdmin`, `AuthenticatedOwner`, their Layers, and `adminRoute`. Declare roles and permissions with `@shivaedev/access`, pass the role set once in `betterAuthMount(options, { roles })` and reuse its returned `sessions`, or configure `sessions.roles` for another provider. Replace role middleware with a class extending `permissionMiddleware<Self>()(id, permission)`, provide `permissionLayer(Middleware, sessions)`, and use `permissionRoute(sessions, permission)` for HTTP routes. Read `SessionUser.permissions` or the client session's `user.permissions` with `hasPermission`; use the application's access policy for record ownership. Unknown stored roles fail visibly and must be migrated to declared strings.
- Admin pages require `AdminPermission` from `@shivaedev/admin/permissions.ts`. Grant its `OpenAdmin` permission to the application's operator roles and provide `permissionLayer(AdminPermission, sessions)`. User role writes and controls require Platform's `ChangeUserRoles` permission. The existing admin role-list editor and last-owner invariant retain their storage format; declare its stored combinations in the application role set until migrating that editor.

## 0.33.0 - 2026-10-26

### Added

- Add the admin Users page, native RPC handlers and React view for paginated app users and owner-managed roles. Register `UsersPage` with `usersHandlers` beside Jobs and mount `UsersView` using its bound query and role action.
- Add Platform auth user listing and transactional role changes on the existing Better Auth PostgreSQL schema, with typed owner-only and last-owner failures, change invalidation and actor/timestamp logs.
- Mount Users in the starter and generated apps. Existing apps receive the wiring with `pnpm dlx @shivaedev/create-app@latest update` after these packages are released; review template conflicts and install dependencies. Newly bootstrapped administrators also hold the owner role.
- Provide the shared expected failure schemas and `rejectedField` in `@shivaedev/effect-contract/errors/`, so browser-safe contract consumers can use them without depending on Platform. Tags, schema fields and RPC encoding remain the same.
- Run Fleet and Work Board together with `work-fleet up <board-dir>`, with exclusive board ownership, process and code-change restarts, combined logs, `up --status` and clean shutdown through `down`.
- Work Board coordinates command-line process ownership with Fleet supervision and refuses a hand-started server while `up` holds its directory.
- The HTTP host accepts Effect’s native `gracefulShutdownTimeout` so supervised processes can finish active requests before restarting.

### Changed

- Require Better Auth 1.7.11, whose plugin types support `testUtils()` with `exactOptionalPropertyTypes` without a wrapper.

### Breaking

- Remove `authTestUtils` from `@shivaedev/platform/server/better-auth/testing.ts`. Import `testUtils` from `better-auth/plugins` and call it with the same options instead. Keep importing `signedInUser` and `storedProviderAccounts` from Platform.
- Move all imports from `@shivaedev/platform/errors/taxonomy.ts` to `@shivaedev/effect-contract/errors/taxonomy.ts`, and from `@shivaedev/platform/errors/rejectedField.ts` to `@shivaedev/effect-contract/errors/rejectedField.ts`. The old modules are removed. Add a direct `@shivaedev/effect-contract` dependency if the consuming package does not already declare one. Admin, GitHub, Work Board and Work Fleet public failure types now refer to these shared classes.
- Generated apps use the new imports. The create-app updater applies the starter changes through its usual three-way patch; it does not rewrite imports in app-owned files. Replace both old import paths above in those files when upgrading existing apps.

## 0.32.0 - 2026-10-25

### Added

- Allow explicitly listed native origins through appHost RPC and auth routes with exact CORS responses and bearer-only cross-origin sessions. Native WebView fetch keeps incremental NDJSON delivery and cancellation while existing transport protections remain in place.

## 0.31.0 - 2026-10-25

### Added

- `adminRoute(sessions)` guards host route handlers with the session and Origin policy and the admin role, providing request identity and mapping authorization refusals to HTTP responses while preserving handler responses and typed failures.
- Document mounting the admin route guard over `/admin`, its descendants and its HTML fallback before static SPA serving. Authorization rejections return `Cache-Control: private, no-store`.
- Opt in to signed Better Auth bearer sessions for bundled native clients through the auth host mount. Browser responses retain HttpOnly cookies without exposing credentials; cookies take precedence over bearer headers. Sign-out and native session replacement revoke the old credential and end its live subscriptions on revalidation.

### Changed

- Mark every app-host native RPC response `Cache-Control: private, no-store` at the outer response boundary, including mixed batches, typed failures, transport failures and streams.

## 0.30.0 - 2026-10-25

### Added

- Resolve session-scoped contract subscriptions and command invalidations from request-local `Identity.id`, isolating accounts while notifying other sessions of the same account. Authenticated identity, profile, provider-account and role middleware preserve commit-bound publication and key deduplication.

### Breaking

- Hosted contracts must supply application handlers with `Api.application.toLayer(...)` and leave `$changes` to `appHost`. Custom `$changes` handlers must accept generated query references, call `resolveChanges(rpc, queries)` from `@shivaedev/platform/server/rpc-server/sessionKeys.ts` inside the authenticated stream invocation, and pass both `keys` and `context` to `changes.stream`. Do not accept client-supplied physical keys or scope, or resolve identity while constructing a shared Layer.
- Tracing publishes only unscoped command invalidations. Custom authentication middleware for session-scoped contracts must wrap the invocation with `sessionCommandChanges(effect, rpc, payload)` from `@shivaedev/platform/server/commandChanges.ts` inside its request-local `Identity` provider. Platform's authenticated identity, profile and role middleware do this automatically. Explicit transaction invalidations must use `invalidationKeys(keys, { scope: identity.id })` to share the same scope and deduplication.

## 0.29.0 - 2026-10-25

### Added

- Interrupted RPCs log `RPC interrupted` at debug with request identity, duration and a redacted payload, and mark their trace span with `rpc.interrupted: true`.

### Changed

- Each mounted host owns its in-memory rate-limit buckets and releases them with its scope.
- Starter stories import the application host without resetting modules.
- Application test configuration no longer inlines Better Auth for module resets.

## 0.28.2 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.28.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.28.0 - 2026-10-25

### Added

- effect-sql records the database release after successful migrations and coordinates worker drain with typed PostgreSQL heartbeat rows.
- effect-pg-boss pauses fetching while the database belongs to another release, finishes active jobs, and resumes when its release owns the database again.
- Platform migration options accept an optional `release` for deployment migration and worker readiness.
- Generated workers step aside for a newer release and drain on SIGTERM, with queue expiry, stop timeout and Railway draining configured together.

## 0.27.0 - 2026-10-25

### Added

- Look up other users' public names and images with `userProfiles(auth, userIds)` through Better Auth's adapter, without exposing email, role, session or account data.
- `@shivaedev/platform`: `authDatabase` accepts optional `max` and `application_name` pool settings.

### Changed

- `@shivaedev/create-app`: Starter stories run the web host and worker with test-sized SQL, authentication and jobs pools.

## 0.26.0 - 2026-10-25

### Added

- `@shivaedev/effect-sql` exports `pendingPostgresMigrations` to read pending ledger migration IDs and names and schema component names and details.
- `@shivaedev/platform` logs migration wait start, periodic progress, completion and timeout through Effect's logger with pending migration and component annotations. `migrations.progressInterval` controls progress logging independently of polling and defaults to 30 seconds.
- Outbound HTTP client status errors, clock-based Retry-After parsing, lazy same-origin Link pagination, and bounded bytes, text and Schema-decoded JSON response readers.
- Let `signedInUser` create provider accounts without credentials and expose `storedProviderAccounts` to read account IDs and credential-presence booleans without returning secret values.

### Changed

- `@shivaedev/create-app`'s starter worker uses the host's migration wait logs and keeps its job readiness line.

## 0.25.4 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.25.3 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.25.2 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.25.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.25.0 - 2026-10-25

### Added

- Migration options accept schema components beside the numbered loader. Components apply after the ledger commits and report pending work through the same readiness check and host wait loop.
- `pgBossSchema` registers pg-boss installation and upgrades as a schema component, reporting the schema's installed and required versions.
- Quality provides a React application TypeScript preset, shared Vite and Vitest configuration helpers, application hook setup, and the shared application CI command.
- Platform provides configured local database preparation and a development runner for the server, worker and Vite processes.

### Changed

- Generated apps migrate pg-boss through their migration list and start producers and workers with schema migration disabled.
- Generated apps reference their packages’ foundation configuration and helpers so dependency updates carry shared fixes into existing apps.

### Fixed

- Better Auth mount failures log their redacted cause at error level in the request trace before returning the existing 503 response.
- Migration-step controllers capture schema-component services when constructed, keeping subsequent migration calls free of external service requirements.

## 0.24.2 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.24.1 - 2026-10-24

### Changed

- Align published dependency and peer pins and the generated starter with React and React DOM 19.3.1, TanStack Router 1.170.45, Better Auth 1.7.10, happy-dom 21.0.3 and Vitest 5.0.5. The starter also uses pg-boss dashboard 1.12.1.

## 0.24.0 - 2026-10-21

### Added

- Expose test-only Better Auth database readouts and faults for the default auth schema so application stories do not issue SQL against provider-owned tables.

## 0.23.1 - 2026-10-19

### Fixed

- Wait for application database query and listener sockets to disconnect before host and worker scopes finish closing.

## 0.23.0 - 2026-10-19

### Added

- `betterAuthMount(options, { signIn })` takes a sign-in policy: provider accounts allowed through `allowedAccounts`, which reads `AUTH_ALLOWED_ACCOUNTS` (such as `github:1001,github:1002`) through Effect Config and the `AllowedAccounts` Schema, and an optional application rule Effect such as an organization membership check. Better Auth's `validateUserInfo` and `session.create.before` hooks refuse a sign-in the policy does not admit with `sign_in_refused`, before a user or session exists.
- The mount returns `admittedSessions(getSession)`, which rechecks the policy for each resolved session: a user it no longer admits is refused with `Unauthorized` on the next request and loses every stored session. Rule answers are reused for `recheckInterval`, five minutes by default.
- The mount returns `revokeUnadmitted`, an Effect that revokes the sessions of every user the current policy no longer admits and reports `{ users, sessions }`.

## 0.22.1 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.22.0 - 2026-10-19

### Added

- RPCs declare the role they need as middleware. `AuthenticatedAdmin` and `AuthenticatedOwner` from `rpc/middleware.ts`, with `authenticatedAdminLayer(sessions)` and `authenticatedOwnerLayer(sessions)` from `server/rpc-server/roles.ts`, provide `Identity` and `SessionUser` to the handler and fail in the middleware's error channel with `Unauthorized` when the caller is signed out and `Forbidden` when the role list lacks `admin` or `owner`. Live streams behind them end with `Forbidden` at the next session revalidation after the role is removed. Replace `requireAdmin` calls inside RPC handlers with `.middleware(AuthenticatedAdmin)` on the RPC; `requireAdmin` remains the guard for HTTP routes.
- `hasRole(user, role)` from `rpc/hasRole.ts` is the browser-safe role check over a user's comma-separated role list that the middleware and `requireAdmin` share.

### Fixed

- Host types account for framework-provided `$changes` handlers, so contracts with typed changes streams compose with application handler layers. Without a changes service, hosts preserve an application-supplied change handler or keep the stream idle. Public configuration handlers leave the reserved stream to the host.

## 0.21.1 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.21.0 - 2026-10-19

### Changed

- Authenticated RPC streams revalidate their session every 30 seconds and end with `Unauthorized` after sign-out or revocation. Set the new optional `SessionPolicy.streamRevalidationInterval` (`Duration.Input`) to choose an application's interval. Session-store availability failures leave existing streams running until the next check.
- Add `revalidateStream(policy, rpc, id, lookup)` in `server/rpc-server/revalidateStream.ts` to wrap a native RPC invocation Effect with the same session monitor.
- Provider-account reads retain only successful lookups for the call. A failed lookup can recover on the next read.

### Breaking

- `MaybeAuthenticated` now includes `Unauthorized` in its middleware error union. Signed-in optional-auth streams end with that error after session removal. Handle `Unauthorized` in exhaustive error matches; subscribe again without credentials to continue as an anonymous caller. Anonymous subscriptions and unary missing-session behavior are unchanged.

## 0.20.3 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.20.2 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.20.1 - 2026-10-19

### Added

- effect-react exports `actionTrace(effect, name?)` from `actionTrace.ts` to group an action's RPC Effects under a fresh trace. Editor saves and create submissions automatically group their save Effects in a `ui.submit` trace. Native HTTP RPC clients send W3C trace context through the host to SQL and job enqueueing; pg-boss worker attempts retain their separate, linked traces.

### Fixed

- Platform appHost preserves incoming W3C `traceparent` context for RPC handling even without an installed tracer or exporter. Request ids stay annotated on the RPC span.

## 0.20.0 - 2026-10-19

### Added

- Expose `redactWire(value, sensitive?)` for native failure serialization without diagnostic collection, depth, binary or string summaries. `redactText(text, sensitive, maxLength?)` accepts an optional length limit; `Infinity` disables truncation while retaining the existing credential and key masking.
- `appHost` accepts one `config.sensitiveKeys` list and derives sensitive field names from its RPC schemas' `Schema.Redacted`, `Schema.RedactedFromValue` and `sensitive: true` annotations. These names mask log annotations, RPC failure and defect payloads, reported causes and exported trace attributes, including nested structured data. Successful RPC results retain application data; free-text scanning keeps the existing credential and key rules.
- Expose `RedactionPolicy`, `schemaSensitiveKeys`, `redactingDiagnostics`, `redactRecord`, `redactingTracer` and `redactingRpcSerialization` for native boundary composition. `redactOtlpText` accepts an optional third sensitive-key predicate. `redactDiagnosticCause` and `redactingErrorReporter` also redact typed failure diagnostics; `redactCause` retains typed failures for middleware composition.
- The predicate returned by `schemaSensitiveKeys(group, extraKeys?)` exposes `maskFailure(tag: string | undefined, reason: "Fail" | "Die")`. Pass it as the optional third argument to `redactingRpcSerialization(wire, sensitive, maskFailure?)` to protect sensitive roots without fixed field names. Serialization correlates RPC responses with decoded request tags; an unassociated defect uses the host's conservative defect policy.

### Fixed

- Preserve public RPC failure collections, deeply nested values and long text after schema encoding, so client payloads are not changed by diagnostic output limits.
- Apply failure masking to both native numeric and string request IDs, including sensitive root-schema policies.
- Copy native cause stack frames with callable stack suppliers and valid parent links. Truncated parent chains end with `undefined`, so deep public stacks remain usable by error reporters and OTLP exception formatting.
- Mask entire RPC failure values when a sensitive source encodes to a top-level scalar or record whose output keys cannot be named. Other RPC failures and successful results retain their application data.
- Rebuild diagnostic failure, defect and interruption reasons with only sanitized annotations, so marking `stack` sensitive removes native `Cause.StackTrace` and `Cause.InterruptorStackTrace` metadata from reporter causes and exported traces.
- Honor sensitive annotations on schema checks and nested check groups in logs, RPC failures and exported span attributes.
- Apply the source `_tag` sensitivity before tracing copies an error tag into `rpc.failure`, so schema annotations and host-listed keys also protect the failure log.
- Apply sensitive-key declarations to non-enumerable Error `cause`, `message`, `name` and `stack` fields in reported causes and exported exceptions. Mask stacks when the name or message is sensitive, so their native stack headers cannot repeat those values.
- Apply the same stack masking recursively to Error values in log messages and annotations, reported causes and exported span attributes. Expose `redactErrorStack(error, sensitive)` for the shared native Error stack policy.
- Carry sensitive field names through `Schema.encodeKeys` so renamed failure fields and diagnostics stay redacted. Collect declarations before propagating encoded names until stable, making direct and chained mappings independent of schema traversal order. Detect sensitive descendants throughout the transformation source, including app-listed keys, so flattening nested fields cannot lose their sensitivity. Derive policy without executing encoder callbacks and mask every declared encoded target field, including every union branch, because opaque callbacks cannot guarantee field provenance.
- Mask the enclosing field when a sensitive source encodes to a scalar, including host-listed keys. Preserve native RPC protocol tags while masking application error fields.
- Mask encoded Error stacks in RPC failure payloads when `message` or `name` is sensitive, including `Schema.Defect({ includeStack: true })`.

### Breaking

- Sensitive fields in RPC failure payloads now contain `<redacted>` after schema encoding. Client error schemas with sensitive fields must accept that marker (for example, union the field schema with `Schema.Literal("<redacted>")`) or omit the field from the wire error schema. An encoder with a sensitive source masks all declared output fields, including otherwise public fields and error discriminators; client wire-error schemas must accept those markers too. Fields containing sensitive array items or record values are masked as a whole. If a sensitive error encodes to a scalar or record at the root, the entire error is replaced by the marker; client wire-error schemas must accept a string marker in place of that error. Successful responses keep their existing schemas and values.

## 0.19.0 - 2026-10-18

### Added

- Database hosts serve contract change subscriptions, and command declarations publish their remaining invalidation keys after handlers succeed, without repeating keys already announced by their repository commits.

### Breaking

- `appDatabase` and database-backed `appHost` enable PostgreSQL change delivery by default. The channel derives from the application name or database name; `config.changes.channel` overrides it and other change settings remain optional. Use the same application name or channel across web and worker processes. Remove application subscription handlers and repeated command invalidations.
- Direct callers of the low-level `appHostHttp`, `migratedHost` and `deferredHost` builders pass `AppChanges` as the final argument. The ordinary `appHost` call signature stays the same.

## 0.18.2 - 2026-10-18

### Changed

- Release with updated workspace dependencies.

## 0.18.1 - 2026-10-18

### Changed

- Release with updated workspace dependencies.

## 0.18.0 - 2026-10-18

### Added

- effect-sql exports `clientOptions(options, { snakeCase? })` and `SqlNameTransforms` from `clientOptions.ts`. New clients configured with this helper use Effect SQL's native camelCase-to-snake_case query names and snake_case-to-camelCase results by default. Pass `{ snakeCase: false }` to preserve native names, or supply native transform functions in the options.
- Platform's app database and app host configuration accept native `transformQueryNames` and `transformResultNames`, so applications can use effect-sql's client options without replacing the host's database layer.
- Declare public client configuration once with `publicConfig(schema)` from `rpc/publicConfig.ts`. Load it at host startup with `publicConfigLayer` from `server/rpc-server/publicConfigLayer.ts` and read the generated contract through native atoms and effect-react's `useQuery`. Only declared fields reach the client; missing or invalid required values fail startup with a typed `ConfigError`.
- `@shivaedev/platform/better-auth.ts` exposes `betterAuthMount(options)`, returning a typed Better Auth instance and native `/api/auth/*` route Layer with a 503 fallback, trusted-peer forwarded-IP handling and Config-controlled rate limiting. Applications supply their Better Auth options and RPC session policy.
- `authDatabase(url)` scopes the Better Auth PostgreSQL pool, logs idle-client errors at Debug and waits for clients to disconnect on release. The entry uses the existing Better Auth integration and the optional `pg` peer.
- Platform exports `authTestUtils(options?)` and `signedInUser(auth, fields)` from `server/better-auth/testing.ts` for typed Better Auth test utilities and signed-in story preconditions with user fields and roles, without OAuth or password hashing.
- Test-story exports `seedCookies(cookies)` and `DomCookie` from `seedCookies.ts` to seed happy-dom's cookie container, including HttpOnly session cookies accepted by a real HTTP host.

### Changed

- Newly generated applications configure snake_case SQL columns through effect-sql. The starter migrates existing note ownership and word-count columns while retaining camelCase model fields.
- Import `betterAuthMount` and `authDatabase` from `@shivaedev/platform/server/better-auth/mount.ts`, the module's own path under the package's wildcard export. The separate `@shivaedev/platform/better-auth.ts` entry is removed.

### Breaking

- Provider accounts load when a handler asks for them. Replace `SessionUser.providerAccounts` array reads with `yield* (yield* SessionUserWithProviderAccounts).providerAccounts`, declare `AuthenticatedUserWithProviderAccounts` on the RPC, and install `authenticatedUserWithProviderAccountsLayer(sessions)`. Add `AuthUnavailable` and `Unauthorized` to the RPC's error schema because account lookup failures now fail the reading handler. Base `SessionUserValue` no longer has `providerAccounts`.
- A custom session provider supplies `user.providerAccounts` as `Effect<readonly ProviderAccountValue[], AuthUnavailable | Unauthorized>`, described by the new `ProviderAccountsSessionShape`, instead of an array. The request boundary memoizes this Effect and projects its results to provider and account IDs. `betterAuthSessions(getSession, getProviderAccounts)` supplies this shape; without a lookup its session user has no accounts field. `SessionUserWithProviderAccountsValue` describes the accounts-capable handler profile. Identity-only requests do not call the lookup, and repeated reads share one lookup per request.

## 0.17.0 - 2026-10-18

### Added

- `appHost` accepts a native `preflight` Layer that builds before migration checks or execution and application startup. Typed failures stop startup; its services remain available to migrations, application construction, application services, RPC handlers and host callers, and its resources close with the host scope. The host option types accept preflight service, error and requirement parameters and require the Layer whenever any of those types are declared.
- Export `AppHostFactory`, `AppHostInput` and `HostPreflight` types for annotated host factories, inputs and preflight options.

### Breaking

- `requireAdmin` now requires `SessionUser` and fails with `Forbidden` for non-admin users. Put RPC handlers behind `AuthenticatedUser`, and wrap HTTP handlers with `withSessionUser`, so authentication supplies the profile and rejects signed-out requests with `Unauthorized`.

## 0.16.1 - 2026-10-18

### Fixed

- Report an expired session during Better Auth's provider account lookup as Unauthorized instead of AuthUnavailable.

## 0.16.0 - 2026-10-18

### Added

- Export `requireAdmin` from `rpc/requireAdmin.ts` to guard request-local users with typed `Unauthorized` and `Forbidden` failures. Session users carry the provider's optional role, and `withSessionUser` from `server/rpc-server/session.ts` shares the identity boundary between HTTP routes and RPC middleware.
- `appHost` and `appDatabase` accept `migrations.mode: "wait"` to poll the migration ledger before starting application services, with configurable `pollInterval` (one second by default) and `waitTimeout` (five minutes by default). Timeout preserves the schema check's native `MigrationError`, and interruption closes the waiting host's database pool.
- `server/MigrationOptions.ts` exports `MigrationOptions<R = never>`, the migration settings used by `AppDatabaseOptions.migrations`.

### Fixed

- App hosts apply request tracing to every served RPC, wrapping authentication and handlers even when the shared group omits `RequestTracing`. Existing declarations run once at the outermost middleware boundary; failures log redacted payloads with request ids.

### Breaking

- Every module's import path is now its path under `src/`. Server modules gain a `server/` prefix and keep their file names, for example `server/appHost.ts`, `server/rpc-server/boundary.ts`, `server/better-auth/rowAdapter.ts`, `server/runtime/makePlatform.ts` and `server/testing/makePlatformIt.ts`. `errors/rejected-field.ts` becomes `errors/rejectedField.ts`.

## 0.15.0 - 2026-10-18

### Added

- Opt in to provider account IDs on `SessionUser.providerAccounts` by passing a `GetProviderAccounts` lookup to `betterAuthSessions`. Export `ProviderAccountValue` (`providerId`, `accountId`) and `SessionWithProviderAccounts` for typed access without querying Better Auth’s account table.

## 0.14.4 - 2026-10-18

### Fixed

- Align published framework dependencies with the current releases.

## 0.14.3 - 2026-10-18

### Fixed

- Bound OTLP HTTP export attempts to 10 seconds by default, honor standard general and traces-specific timeout variables, and read the batch interval, size and shutdown timeout through Effect Config.
- Redact bare `sig` assignments, including short errors such as `error: sig=...`, and PEM private-key blocks from exported trace values in both JSON and protobuf.
- SQL spans from `appDatabase` and `appHost` report the host and port from `DATABASE_URL`, including address query parameters, while keeping the connection URL redacted.

## 0.14.2 - 2026-10-17

### Fixed

- Align published framework dependencies with the current releases.

## 0.14.1 - 2026-10-17

### Added

- `appHost({ application, migrations, config? })` evaluates a native Effect returning HTTP host options only after migrations or the schema-current check finishes. Construction keeps typed errors, requirements and scoped resources in the host Layer.

### Fixed

- Honour OTLP protocol configuration, including the traces-specific override, with native Effect JSON and protobuf encoders and sensitive diagnostic redaction in both. Default to `http/protobuf` as recommended by OpenTelemetry and fail configuration for unsupported protocols.
- Name exported HTTP server spans with the method and matched route template, preserving `http.route` and incoming trace context; unmatched requests retain the method alone.
- Warn on the first failed OTLP export with the collector status and redacted answer, and include `OTEL_SERVICE_VERSION` as `service.version`.
- Security fix: `otlpTracing` redacts every URL query value, fragment and userinfo before exporting traces, including HTTP server and client spans, events and links. Paths and query parameter names remain readable. Platform 0.13.0 and 0.14.0 exported URL query values; apps with tracing enabled should upgrade.

## 0.14.0 - 2026-10-17

### Added

- `appHost` serves unauthenticated `GET /health` with an empty, uncached response: 200 when its database probe succeeds within two seconds, or 503 when SQL is absent, unavailable or times out.
- `appDatabase` and database-backed `appHost` accept `migrations.mode: "check"` to verify required migration IDs and names without applying migrations or creating a ledger. Missing or pending migrations fail startup with native `MigrationError`; the default migration mode is unchanged.

### Fixed

- Align published contract, Prisma and tRPC dependencies with the current framework releases.

## 0.13.0 - 2026-10-17

### Added

- `otlpTracing` in `otlpTracing.ts`: a scoped Effect Config Layer for OTLP/HTTP JSON trace export. `appHost` enables it when an exporter endpoint is set; workers can provide the same Layer. Collector failures preserve requests and scoped shutdown; serialization redacts sensitive diagnostics.

## 0.12.1 - 2026-10-16

### Fixed

- `appHost` infers service requirements from inline generic service factories inside `Layer.unwrap`, including hosts returned after generator yields. Hosts with no remaining requirements can launch through `NodeRuntime.runMain` without binding the service Layer or generator first; omitted services and annotated options keep their existing behavior.

## 0.12.0 - 2026-10-16

### Added

- `trustedProxyPeer(trustedProxy?)` from `@shivaedev/platform/rpc-server/local.ts` compiles the host's IP address and CIDR proxy matching into a reusable address predicate. Missing or malformed configuration matches no peer.
- `trustedProxyRanges(trustedProxy?)` from the same module returns equivalent ranges for forwarded-header integrations. The host matcher uses the same normalization: mapped IPv6 addresses and CIDRs become IPv4 entries, including hexadecimal forms, while broader IPv6 ranges retain both address families. Missing or malformed configuration returns an empty list.

## 0.11.0 - 2026-10-16

### Added

- Export `readBoundedBody` and `RequestBodyTooLarge` from `@shivaedev/platform/boundedBody.ts`. Native Node HTTP routes can apply Effect's `HttpIncomingMessage.MaxBodySize` and return 413 for oversized content lengths or chunked bodies while keeping the connection usable and preserving accepted bytes.

## 0.10.0 - 2026-10-16

### Added

- `appHost` and its options types accept an omitted `services` Layer for apps without services of their own. Annotated options require a Layer when they declare service outputs, errors or requirements. Existing service Layers keep their behavior, and migrated hosts still provide database services to handlers.
- Signed-in handlers can read the current user's id, name and email: declare `AuthenticatedUser`, read `SessionUser`, and merge `authenticatedUserLayer(sessions)` beside the handlers. `Identity` keeps its `{ id }` shape.

## 0.9.0 - 2026-10-16

### Added

- `SessionUser` and `SessionUserValue` expose the signed-in user’s id, name and email beside the unchanged `Identity`. `AuthenticatedUser` and `authenticatedUserLayer` provide both services from a `UserSessionShape` provider, with typed authentication failures and request-local profiles.

## 0.8.0 - 2026-10-14

### Breaking

- The optional `better-auth` peer is now `1.7.7`. Upgrade Better Auth with Platform; Better Auth 1.7 accepts Vitest 5 as a peer.
- Better Auth 1.7 moved native joins from `experimental.joins` to `advanced.database.joins`. The Effect Prisma storage adapter still rejects native joins, and its error no longer calls them experimental.

## 0.7.0 - 2026-10-13

### Added

- `appHost` accepts `rpcPath` to choose the NDJSON RPC route; it still defaults to `/rpc`.
- `appHost` accepts `policy: "loopback"` for local RPC without a session provider; `AppLocalHostOptions` describes this form. The transport still requires a loopback peer and Host, matching or absent Origin, and NDJSON content type; proxy trust does not apply to this policy.
- `appHost` can omit `migrations` to start without a PostgreSQL pool or database configuration. `AppHttpHostOptions` describes this form while `AppHostOptions` retains its required migrations. Applications can provide an `appDatabase` layer through `services`; existing callers that supply migrations keep the migrated database composition.
- `appDatabase` and the migrated `appHost` accept `config.maxConnections` to bound the PostgreSQL pool.
- `appHost` forwards `config.disablePreemptiveShutdown` to the native Node host so a scoped daemon can interrupt its RPC streams during shutdown. The native default remains unchanged when omitted.
- `appHost` accepts an optional native HTTP router layer through `routes`, so application endpoints such as Better Auth share the RPC and asset host.
- `appHost.assets` also accepts native static-server options, including `spa: true` for browser route deep links. Existing directory strings keep their behavior.
- `AppHostOptions.config.trustedProxy` / `TRUSTED_PROXY` and `localRpcGuard(effect, trustedProxy?)` accept comma-separated IPv4 and IPv6 addresses and CIDR ranges, including IPv4-mapped IPv6 peers. Invalid proxy addresses or ranges fail `appHost` startup with a typed `ConfigError` before migrations, services or HTTP start.
- `appHost` accepts `config.maxBodySize` and the `MAX_BODY_SIZE` environment variable to limit RPC request bodies in bytes; explicit config takes precedence.

### Changed

- `appHost` accepts native router layers with typed request error annotations in `routes`, so applications can keep their route failures typed through the HTTP boundary.
- RPC request bodies default to a 1 MiB limit. Oversized NDJSON requests return a 4xx before any RPC handler runs.

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/platform-node`, `@effect/sql-pg` and `@effect/vitest` 4.0.4 alongside it; `@effect/vitest` 4.0.4 requires Vitest 5.

## 0.6.1 - 2026-10-12

### Added

- `appHost`, `appDatabase`, `AppChanges`, `AppHostOptions` and `AppDatabaseOptions` in `appHost.ts`: one scoped local HTTP/NDJSON RPC host with transport guard, session middleware, static assets, migrated PostgreSQL and commit-bound live hints; the database Layer also serves workers. The host requires the optional `@effect/platform-node` and `@effect/sql-pg` peers.
- `AppHostOptions.config.host` / `HOST` and `config.trustedProxy` / `TRUSTED_PROXY` allow a non-loopback listener and same-origin HTTP/NDJSON RPC through an exact trusted proxy peer. `localRpcGuard(effect, trustedProxy?)` accepts the same proxy address; loopback defaults and typed RPC refusals are preserved.
- `rpc-server/local.ts` exports `localRpcGuard(effect)` to reject local HTTP RPC requests before the handler runs unless their remote address and Host are loopback, their Origin is absent or matches the HTTP Host, and their content type matches the native RPC serialization. It needs no session provider. The module also exports `loopbackOnly(handler)` and `sameOrigin(request)` for local HTTP routes.
- Export `InternalServerError` and `ServiceUnavailable` Schema errors from `errors/taxonomy.ts` for RPC contracts without authentication middleware.
- Export `rpcBoundary(schema, { unexpected, message? })` and `RpcBoundaryOptions` from `rpc-server/boundary.ts`. Declared rejections keep their identity; unexpected failures and defects become one declared rejection with a redacted public message and the original server-only cause. Success and interruption remain intact.

### Changed

- Pin the optional `better-auth` peer dependency to 1.6.33, the current 1.6
  release, up from 1.6.30.
- Keep the existing core defining-module import paths through explicit exports while grouping their peer-free implementation under `src/core/` and enforcing its optional-peer boundary from the package manifest.
- Prefix testing harness type parameters with `T`; their constraints, defaults and inferred types stay the same.
- Document the package purpose, request boundaries, integrations and API with agent guidance, a north star and a roadmap; publish `docs/` alongside the README.
- Build package JavaScript, declarations and source maps with TypeScript 7.

### Fixed

- Declare `@shivaedev/types` as a dependency of the shipped testing entry point instead of a development-only dependency.

## 0.6.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module (`src` under the `source` condition, `dist` otherwise), so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/platform/better-auth`: `@shivaedev/platform/better-auth/adapter.ts` (`EffectPrismaAdapterOptions`, `effectPrismaAdapter`)
  - `@shivaedev/platform/errors`: `@shivaedev/platform/errors/rejected-field.ts` (`RejectedField`, `rejectedField`), `@shivaedev/platform/errors/taxonomy.ts` (`AuthUnavailable`, `BadRequest`, `Conflict`, `Forbidden`, `NotFound`, `PreconditionFailed`, `TooManyRequests`, `Unauthorized`)
  - `@shivaedev/platform/node-http`: `@shivaedev/platform/node-http/subscription-signal.ts` (`NodeSubscriptionSignal`, `NodeSubscriptionSignalOptions`, `nodeSubscriptionSignal`)
  - `@shivaedev/platform/rpc-server`: `@shivaedev/platform/rpc-server/adapters/better-auth-sessions.ts` (`betterAuthSessions`, `GetSession`), `@shivaedev/platform/rpc-server/origin.ts` (`OriginPolicy`, `OriginRequest`, `TrustedOriginsOptions`, `trustedOrigins`), `@shivaedev/platform/rpc-server/redact.ts` (`redact`), `@shivaedev/platform/rpc-server/redact-cause.ts` (`redactCause`, `redactDefect`, `redactingErrorReporter`), `@shivaedev/platform/rpc-server/sensitive.ts` (`isSensitiveKey`, `SensitiveKey`), `@shivaedev/platform/rpc-server/session.ts` (`authenticatedLayer`, `maybeAuthenticatedLayer`, `resolveSession`, `SessionPolicy`, `SessionProvider`, `SessionShape`), `@shivaedev/platform/rpc-server/tracing.ts` (`RequestTracingOptions`, `requestTracingLayer`), `@shivaedev/platform/rpc-server/transport.ts` (`transportHeaders`)
  - `@shivaedev/platform/rpc`: `@shivaedev/platform/rpc/identity.ts` (`Identity`, `IdentityValue`, `OptionalIdentity`, `RequestId`), `@shivaedev/platform/rpc/middleware.ts` (`Authenticated`, `MaybeAuthenticated`, `RequestTracing`)
  - `@shivaedev/platform/runtime`: `@shivaedev/platform/runtime/make.ts` (`makePlatformRuntime`), `@shivaedev/platform/runtime/types.ts` (`PlatformRuntime`, `PlatformRuntimeBuildError`, `PlatformRuntimeOptions`, `PlatformRuntimeServices`)
  - `@shivaedev/platform/testing`: `@shivaedev/platform/testing/types.ts` (`MakePlatformItOptions`, `PlatformHarness`, `PlatformIt`, `PlatformTest`, `PlatformTester`), `@shivaedev/platform/testing/vitest.ts` (`makePlatformIt`)
- The `better-auth/` modules import `all` and `or` from `@prisma-next/sql-orm-client`, so it is a new optional peer beside `@shivaedev/effect-prisma` for `better-auth/adapter.ts`.

## 0.5.2 - 2026-10-04

### Changed

- The harness tests run on the package's own auth test database instead of borrowing `@shivaedev/effect-prisma`'s test contract.

## 0.5.1 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

## 0.5.0 - 2026-10-04

### Changed

- Consolidate duplicate test cases around observable package behavior.
- The function members of the Better Auth relation and field types are declared as properties, so TypeScript checks their parameters strictly.

- Validate packed consumers and executable bins through the shared workspace gate.

- Replace JSDoc blocks with a short reason comment, so the package passes the comment rules of `@shivaedev/quality`.

- Build with the `@shivaedev/quality` tsconfig presets, which target ESNext and allow only erasable TypeScript syntax.

- Type-check with TypeScript 7 only. TypeScript 6 still builds the package.

- Lint and format with the `@shivaedev/quality` Biome preset through `quality lint` at the repository root, which replaces the package's `check` script.

- Run tests through the `@shivaedev/quality` Vitest projects, which take a test's environment from its file name. Type tests are named `*.typecheck.test.ts`.

- Keep `package.json` in sort-package-json key order, checked by `quality lint`.

## 0.4.3 - 2026-09-26

### Changed

- Pin the optional `better-auth` peer dependency to 1.6.30, the current 1.6
  release, up from 1.6.25.

## 0.4.2 - 2026-09-26

### Added

- `TooManyRequests` in `@shivaedev/platform/errors`, a rejection with a
  `message` for a caller that exceeded a rate limit. Effect tRPC sends it as
  `TOO_MANY_REQUESTS`, HTTP 429.

### Changed

- Require Effect tRPC 0.4.1, which maps `TooManyRequests` to HTTP 429 and
  marks input-validation rejections with `invalidInput: true`.

## 0.4.1 - 2026-09-26

### Changed

- Pin the optional `better-auth` peer dependency to exactly 1.6.25, the version
  the package is tested against, instead of `^1.6.25`.

## 0.4.0 - 2026-09-26

### Added

- `@shivaedev/platform/errors`: browser-safe Schema error classes shared by native
  RPC contracts, effect-contract rejections and form field rejections.
- `@shivaedev/platform/rpc`: browser-safe request id and identity services plus
  the `RequestTracing`, `Authenticated` and `MaybeAuthenticated` middleware tags.
- `@shivaedev/platform/rpc-server`: middleware layers for request ids, log and
  span annotation, redacted failure logging, Better Auth sessions and an explicit
  Origin policy. The Origin policy and session provider see only the transport
  request's headers, not headers set inside RPC messages; `transportHeaders`
  gives application middleware the same view.

### Changed

- Require Effect Prisma 0.6.4 and Effect tRPC 0.4.0, which adds declared
  rejections to tRPC error data.

## 0.3.8 - 2026-09-26

### Changed

- Require only Effect. Effect Prisma, Effect tRPC, tRPC server, and Effect
  Vitest are now optional peers, so applications that import only the
  `runtime` and `node-http` entries no longer install Prisma Next, tRPC, or
  Vitest. The `better-auth` entry still requires Effect Prisma, and the
  `testing` entry requires all four.
- Accept any Better Auth 1.x release from 1.6.25 instead of exactly 1.6.25.

## 0.3.7 - 2026-09-04

### Changed

- Require Effect 4.0.0-rc.112, so applications tracking the current release
  candidate install without unmet peer warnings.
- Require Effect Prisma 0.6.3 and Effect tRPC 0.3.4, which move to the same
  Effect release.

## 0.3.6 - 2026-08-30

### Changed

- Require Effect Prisma 0.6.1 and Effect tRPC 0.3.3, which run Effect tests
  through `@shivaedev/effect-test`.

## 0.3.5 - 2026-08-27

### Changed

- Require Effect Prisma 0.6.0 and carry only the Database service through the
  shared application test transaction.

## 0.3.4 - 2026-08-12

### Changed

- Require Effect 4.0.0-rc.108. The 4.0 release candidate starts the stable line,
  so consumers pick up the compatibility promise the betas did not carry.
- Require Effect Prisma 0.5.3 and Effect tRPC 0.3.2, which move to the same
  Effect release.

## 0.3.3 - 2026-08-12

### Changed

- Require Effect 4.0.0-beta.107, so applications can depend on packages such as
  `@effect/platform-node` that are only published against the current beta line.
- Require Effect Prisma 0.5.2 and Effect tRPC 0.3.1, which move to the same
  Effect release.

## 0.3.2 - 2026-08-12

### Changed

- Require Effect Prisma 0.5.1, so the test harness requirement channel names
  the database executor service again instead of collapsing to `never`.

## 0.3.1 - 2026-08-12

### Changed

- Require Effect Prisma 0.5.0, which adds the experimental SQLite entrypoint
  and UTC decoding for zone-less SQLite datetime values.

## 0.3.0 - 2026-08-03

### Added

- Add a Node/Bun subscription signal that combines Web and procedure aborts
  with request and socket close events for reliable long-lived response cleanup.

## 0.2.3 - 2026-08-03

### Fixed

- Require Effect Prisma 0.4.3 so generated timestamp codec references normalize
  to `Date`.

## 0.2.2 - 2026-08-03

### Fixed

- Require Effect Prisma 0.4.2 so applications can normalize generated
  timestamp declarations without recursively expanding client types.

## 0.2.1 - 2026-08-03

### Fixed

- Require Effect Prisma 0.4.1 so PostgreSQL timestamp fields use their runtime
  `Date` types throughout the shared application setup.

## 0.2.0 - 2026-08-03

### Added

- Add a shared application runtime that carries Effect services across tRPC,
  Better Auth, and other promise boundaries.
- Add a Better Auth adapter backed by Effect Prisma, including transaction
  propagation and PostgreSQL filter support.
- Add a `promise` test-harness helper for driving promise-based boundaries
  inside the test rollback transaction.

## 0.1.0 - 2026-08-03

### Added

- Add an opinionated Effect Vitest harness that combines typed tRPC callers,
  direct Prisma access, rollback isolation, and application-owned fixtures.
