# Changelog

## 0.93.0 - 2027-01-02

### Added

- The session that an MCP call brings names the calling program in `program`. An app that brings its own session provider returns it too, or its MCP endpoint answers with an error.

## 0.92.2 - 2027-01-02

### Changed

- Update `@shivaedev/contract` from 0.92.3 to 0.92.4.

## 0.92.1 - 2027-01-02

### Changed

- The log of a call that failed tells a list that was sent by its length, such as `<87 items>`. Until now it held up to 50 of its entries, which can be 50 people with their addresses.

## 0.92.0 - 2027-01-02

### Added

- `Days` from `day.ts` is a schema for a span of days, `{ from, to }` with both included, with `countDays` and `formatDays`. `TakenDays` is what a query answers for a calendar: the days that are taken, and which day it is for the person. The new guide [Book days](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/book-days.md) goes from the table to the page.
- `todayIn(zone)` from `server/todayIn.ts` answers the day at a place, such as a flat or a studio, and an open page reads again when that day is over. `accountDays`, `momentOfClock` and `clockOfMoment` take such a zone too, and `mondayOf` in `day.ts` names a week.

### Fixed

- The log names the hand-over whose statement the database refused, with its file and line. A guest whose hand-over fails no longer keeps the guests after them from being erased.

## 0.91.0 - 2027-01-01

### Changed

- A new password that somebody chose through their mail confirms their address. Where nobody had confirmed it before, provider accounts that were added until then are removed.

### Fixed

- A person's name is one line, so it cannot break the lists and mails it stands in.

### Breaking

- Confirming an address is stricter. The link in the mail works where the person is signed in and in the browser that signed up. Anywhere else, such as on a phone after a sign-up on a computer, the person signs in first. The pages of `account` and `react` lead there by themselves. A page of your own for the link handles the new refusal `SIGN_IN_TO_CONFIRM` and leads to `/sign-in?returnTo=` and its own address. A sign-in page of your own keeps `returnTo` in its address and uses `signIn` of `makeAuth().actions`, which takes the link along. A test that opens such a link signed out signs in first.
- `user.changeEmail.updateEmailWithoutVerification` is a type error and has no effect. An address changes once the link that was sent to it is used. Delete the option.

## 0.90.0 - 2027-01-01

### Changed

- A host starts faster, because each sign-in address takes only its own HTTP methods. Another method gets the same answer as before.

### Fixed

- The nightly removal of expired sessions also removes the expired tokens of connected programs. Before, every refresh left a row in `oauthRefreshToken` for good. Nobody has to connect a program again.

### Breaking

- `trustedProxyPeer` moved from `server/adapters/local.ts` to `@shivaedev/http/server/trustedProxy.ts`.

## 0.89.1 - 2027-01-01

### Changed

- Publish internal changes that other packages of this release build on.

## 0.89.0 - 2027-01-01

### Changed

- open pages that hear of a change at the same moment look up their sessions together, with one question to the database. Each answer still waits for a look-up of its own moment, so whoever signed out or was removed gets nothing more.
- `UserDirectory.names` takes null ids, so a column that became null needs no filter, and an open screen hears when somebody it names changes their name or deletes their account.
- The message about a column that no deletion reaches first says how to keep the row for others. Tests also name a column with both `not null` and `on delete set null`, which would stop every deletion.

### Breaking

- `PersonalTokenRows` is a plain repository. `create`, `recognizes` and `use` are on `PersonalTokenStore` from `server/personal-tokens/service.ts`; in place of `ofOwner` and `revoke`, call `findMany` and `delete` of the repository with the `owner`.

## 0.88.1 - 2027-01-01

### Changed

- `BetterAuthSchemaDrift` names the command that writes the missing migration.

## 0.88.0 - 2027-01-01

### Fixed

- A person's name is trimmed and cut after 100 characters, when they sign up, change it or arrive from a provider. Before, one endless name made every list that shows it slow for everybody else.

### Breaking

- `defineSeed` takes its database from `main.ts seed` and opens none itself. An app that gives its `seed` to `appCommands` changes nothing, and can delete the services that it provided to `run` by hand.
- `addresses` of `UserDirectory` gives only confirmed email addresses, so an app no longer writes to somebody whose address another person typed in. An app that lets people in before they confirm tells them on the screen that mails start after that. A service of your own that looked at `emailVerified` first can go.

## 0.87.1 - 2027-01-01

### Changed

- `startGuest` from `@shivaedev/identity/client/startGuest.ts` takes any Better Auth client, also one without `anonymousClient()`.

### Fixed

- A member who presses "Try it" stays signed in as themselves. They became a new guest.
- `Day` refuses a year before 1000. A date field makes the year 0026 out of a typed "26", and such a row was saved and then found by no month or week.

## 0.87.0 - 2027-01-01

### Added

- A page that is open at midnight shows the new day by itself. A query that asks `AccountClock` which day it is runs again when that person's day ends.
- `AccountPreferences.get` returns `today`, for a page without a query of its own.
- Count with days: `addDays`, `daysBetween`, `weekdayOf` and `formatDay` from `@shivaedev/identity/day.ts`.

### Fixed

- Traces and logs name each sign-in address again, such as `/api/auth/callback/google`, where every one was `/api/auth/*`. A token in an address stays hidden.
- Where the clocks go back over midnight, as in Havana and on the Azores, the day starts at the first midnight. What somebody did in the hour after it counted for the day before.
- `momentOfClock` keeps a corrected time in the zone where it was shown. On the day of a flight west, a correction by five minutes moved the entry by hours.

### Breaking

- An app that registers `accountPreferences()` takes each person's time zone and language from their device. Delete `accountPreferences: true` from `betterAuthMount`.
- Ask `AccountClock` with the names that `accountDays` has. Replace `logicalDay(id)` with `today(id)`, `logicalDay(id, moment)` with `dayOfMoment(id, moment)`, and `dayRange(id, day)` with `boundsOfDay(id, day)`.
- A day is a `Day` from `@shivaedev/identity/day.ts`, not any text. Use it as the schema in payloads and rows, and `Day.make("2026-12-31")` for a day written in the code.
- Write the start of a day as a time: `accountPreferences({ dayStart: "04:00" })` instead of `240`. `AccountPreferences.get` returns it, so call `accountDays(preferences)` without the second argument. Where you build those zones yourself, or send them for another person, add `dayStart` beside `timezone` and `pastZones`, with the schema `TimeOfDay` from `@shivaedev/identity/accountDays.ts`.
- `accountDays` no longer returns `zoneOfDay`. Count from `boundsOfDay(day).start` instead.
- `AccountClock`, and `get` and `set` of `AccountPreferencesStore`, fail with `SqlError` or `SchemaError` instead of `AuthUnavailable`. An operation needs no handler for them, so remove the one for `AuthUnavailable`. Where a function of yours names its errors, name these two.

## 0.86.0 - 2027-01-01

### Added

- `httpRoute(method, path, who, handler)` from `@shivaedev/identity/server/httpRoute.ts` adds a route of your own that says who may call it: `"signedIn"`, a permission or `"anybody"`. A handler that reads `SessionUser` compiles only where the caller is known. It answers the shared errors, keeps every param of the address out of the log, lets no cache keep the answer and lets HTML run no scripts, unless the route sets those headers itself.

  ```ts
  httpRoute("GET", "/api/orders.csv", "signedIn", ordersAsCsv);
  ```

### Changed

- The README shows how a seed runs your app's own commands.
- The guide on a person's day says when a new time zone counts at once.

### Breaking

- The module of the sessions is called `admin.sessions`.
- A `SessionCredential` of your own needs `openProvider`, which opens a provider's page in the phone's browser. `startNative` brings it. In a phone shell that you built yourself, write it as [Other origins](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/other-origins.md#a-phone-shell-that-you-built-yourself) shows, or let it fail if you offer no provider.

## 0.85.1 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.86.1 to 0.87.0.

## 0.85.0 - 2026-12-31

### Added

- The offers to sign in say with `resetsPassword` whether the server mails a link to choose a password.
- `requestPasswordReset` takes `redirectTo`, the page to go on to after the new password. The mail has it as `returnTo`.

### Changed

- The offers to sign in list every provider of the server, also those from `socialProviders` in the options of Better Auth, so their buttons appear by themselves.

### Fixed

- Somebody who goes back to the provider's page and chooses twice ends on your page to sign in, not on an error page of Better Auth.
- A wrong password with a username says "The username or the password is incorrect."
- The mails about an existing account and a forgotten password bring the person to the page that they wanted.

### Breaking

- `password` in the offers to sign in says only that the server has passwords. Read `resetsPassword` to know whether it can mail a link.

## 0.84.1 - 2026-12-31

### Fixed

- A form for `signIn` says at the password that the address or the password is wrong, so an app no longer places that sentence itself.
- Sign-in, sign-up and the forgotten password say beside the field that an address, a name or a password is missing, before anything is sent.
- A link that confirms an account no longer replaces whoever is signed in with the owner of the link. It is refused with `INVALID_USER`, except for a guest. This matters for an app with `autoSignInAfterVerification`, where anybody could send the link of their own account.
- Whoever asks for a new email address twice within a minute is refused with `RATE_LIMITED`. Until now the second ask looked accepted and sent nothing, so a person who corrected a typo could approve the mistyped address and lose the account.

## 0.84.0 - 2026-12-31

### Added

- A `SessionMemory` can say with `changedElsewhere` that another window of the browser wrote it.

## 0.83.0 - 2026-12-31

### Changed

- Sign no token for Better Auth's `set-auth-jwt` header on every session check when the app has the `jwt` plugin. Nothing read it, and a call to the server takes about a quarter less time. Agents get their tokens as before.

### Breaking

- `LinkedAccounts` replaces `SessionUserWithProviderAccounts`, and every operation of a signed-in person has it, so `AuthenticatedUserWithProviderAccounts` is gone. `const user = yield* SessionUserWithProviderAccounts; const accounts = yield* user.providerAccounts;` becomes `const accounts = yield* (yield* LinkedAccounts).list;`, a `name` or `email` comes from `SessionUser`, and a module that declared the other middleware drops it.
- A session provider of your own returns `linkedAccounts` beside `user`, no longer `providerAccounts` on it, and its type is `SessionProvider` without a parameter. `authenticatedUserLayer` and `maybeAuthenticatedLayer` have their own files in `@shivaedev/identity/server/`. `recheckEachUpdate` takes the operation and an Effect that answers with what the caller may know now.
- `UndeclaredDefaultRole` and `DelegationRuleMissing` are gone, because the compiler refuses both mistakes: `defineAuth` takes only a role that `roles` has, and `appCommands` names a delegation rule that no registration provides. If your code catches one of them, delete that.

## 0.82.0 - 2026-12-31

### Added

- Log an error when Google or another sign-in provider refuses the app's secret or does not answer, so it stands on the Errors page and in its mail. Everything else that Better Auth logs is now a warning in the app's own log, with secrets covered.

## 0.81.0 - 2026-12-31

### Breaking

- `loopbackOnly` is gone from `server/adapters/local.ts`, because no application used it. For a page that only this machine may open, check `localTransport()` with the request.

## 0.80.1 - 2026-12-31

### Changed

- Update `@shivaedev/sql` from 0.77.1 to 0.77.2.

## 0.80.0 - 2026-12-31

### Breaking

- An app registers people's time zone, language and units with one line, `export const preferencesRegistration = accountPreferences() satisfies AppModule`, with `accountPreferences` from `@shivaedev/identity/server/accountPreferences.ts`. It makes its own tables, so `accountPreferencesMigration` and `pastZonesMigration` are gone. Delete the migrations that only ran them; tables that exist stay as they are. A migration of yours that works with these tables creates `identity_account_preferences (id text primary key, locale text not null, timezone text not null, units text not null)` itself. `accountPreferences({ dayStart: 240 })` replaces `AccountDayStart` in the registration. The store and the clock join the `ports`, so the services and the ports of every module can use them. Edit the migration in place: where it ran already, it does not run again.

## 0.79.1 - 2026-12-31

### Fixed

- A new password ends an open link to a new email address, as it already ended the sessions and an open link to a copy of the person's data.

## 0.79.0 - 2026-12-31

### Added

- `OpenSessions` tells work that goes on after a request whether somebody is still signed in with the session that asked for it, which `CurrentSession` names. The host provides it to every app with a sign-in.

## 0.78.1 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.84.0 to 0.84.1.

## 0.78.0 - 2026-12-31

### Breaking

- `resolveChanges` takes one query reference instead of a list.

## 0.77.1 - 2026-12-31

### Changed

- Update `@shivaedev/access` from 0.10.3 to 0.10.4.
- Update `@shivaedev/contract` from 0.82.0 to 0.83.0.
- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.
- Update `@shivaedev/http` from 0.26.0 to 0.26.1.
- Update `@shivaedev/rate-limit` from 0.11.3 to 0.11.4.
- Update `@shivaedev/sql` from 0.76.0 to 0.77.0.

## 0.77.0 - 2026-12-28

### Added

- Let people make personal tokens for programs that cannot sign in, with the registration `personalTokens({ prefix })`.

## 0.76.2 - 2026-12-26

### Changed

- Update `@shivaedev/http` from 0.25.0 to 0.26.0.

## 0.76.1 - 2026-12-26

### Changed

- Update `@shivaedev/contract` from 0.81.1 to 0.82.0.

## 0.76.0 - 2026-12-25

### Changed

- A person stays signed in until they have not opened the app for 90 days, instead of 7, so somebody who comes once a month signs in once. Sessions that are open now get the longer time with their next visit. Signing out, a new password, the end of a session by an admin and a deleted account end a session at once, as before.

### Fixed

- A person who changes their password stays signed in on that device and reads "Password changed. Your other devices are signed out." Now and then the page showed sign-in instead.

### Breaking

- `betterAuthOauthProvider` takes `resourcePath`, such as `"/mcp"`, instead of `resource`. `betterAuthMount` puts your address in front of it.
- `session.expiresIn` is no longer an option of `defineAuth`, because every app keeps people signed in for the same time. Delete it.

## 0.75.0 - 2026-12-25

### Added

- `clockOfMoment` and `momentOfClock` in `accountDays` fill a date and a time input from a moment and read them back, in the zones of the account. A form then shows the same time as a list, whatever zone the computer is set to.

### Fixed

- With `accountPreferences` on the mount, a guest's time zone and language are stored before `prepareGuest` runs. `AccountPreferencesStore` answers with them there instead of with `UTC`, so an app can make its example data in the visitor's own time. The client that starts the guest needs `preferencesPlugin()`.
- When somebody saves a new time zone, only that person's open pages are read again. Before, every open query that asks for the account's zone or its days ran again for everybody.

### Breaking

- `betterAuthMount` no longer returns `revokeUnadmitted`. Delete the line that runs it: whoever you took off `signIn.accounts` still loses their sessions at their next request, and their open live connections end at the next change.

## 0.74.0 - 2026-12-25

### Fixed

- When one person changes their time zone, only their own open pages read the account preferences again.

### Breaking

- The `capture` command of `identity.accountPreferences` is gone. `betterAuthMount` with `accountPreferences: true` stores a browser's time zone and locale at sign-in; a story that called `capture` calls `set`. `set` also replaces what is already saved, so drop a `capture` that came second.
- `/api/auth` no longer answers `list-sessions`, `revoke-session`, `revoke-sessions`, `revoke-other-sessions` and `update-session`. The Sessions page of the admin area lists and ends sessions.
- `UserDirectory.list` answers the newest person first, and its `cursor` and `next` are a `UserCursor` from `@shivaedev/identity/users.ts` in place of a string. A loop that hands `next` back as `cursor` only changes the type of its variable.
- `permissionReadPolicy` moved here from `@shivaedev/contract/permissionReadPolicy.ts`. Import it from `@shivaedev/identity/server/permissionReadPolicy.ts`. It asks for the permission itself. Write `readPolicy: permissionReadPolicy(ManageNotes.any)` in place of `permissionReadPolicy(ManageNotes.any, (required) => Effect.map(SessionUser, (user) => hasPermission(user.permissions, required)))`. A policy that asks something else is a plain function: `readPolicy: (payload, viewer) => …`.
- `UserDirectory.signUpsSince` returns when each person joined, by user id, instead of how many joined. Read `.size` for the number.

## 0.73.0 - 2026-12-25

### Breaking

- Remove `Authenticated` and `authenticatedLayer`. Write `AuthenticatedUser` and `authenticatedUserLayer` instead; they provide `Identity` as before, and the signed-in user beside it.
- Remove `revokeAllClients` from `OauthGrants`. End each connection with `revokeClient(userId, clientId)` for the clients that `list(userId)` names. A new password still ends all of them.
- `AuthFailureCode` no longer lists the codes of Better Auth that no form can act on, such as `USER_ALREADY_HAS_PASSWORD`. The client reports those as `UNKNOWN`, with the original in `cause`.

## 0.72.4 - 2026-12-25

### Changed

- The log line of a failed or crashed call has the `userId` of its caller.

### Fixed

- Somebody who corrects an address that was never confirmed has a confirmed one as soon as they open the link sent to the new address. The account stayed unconfirmed before and asked for another mail.
- The copy of a person's data is a whole file when one of their rows has an `int8` column. Before, the download answered 200 and broke off at that row. The number is in the file as text, with all its digits.

## 0.72.3 - 2026-12-24

### Changed

- When the database lacks a table or column of the sign-in, the log names the app's own `auth-migration` command. It named one of Better Auth that changes the database past the app's migrations.

## 0.72.2 - 2026-12-24

### Fixed

- A page that asks for its session while the server stops no longer leaves an `INTERNAL_SERVER_ERROR` with "Pinned connection was released" in the log. In an app's stories this made a screen story fail by chance.

## 0.72.1 - 2026-12-24

### Changed

- `betterAuthOauthProvider` refuses the consent of a guest with the new code `GUEST_NEEDS_ACCOUNT`, so a program never gets a token for a guest.

## 0.72.0 - 2026-12-24

### Added

- A changed time zone counts from the next day, and no finished day moves. `AccountPreferencesStore.set` and the `set` command remember the zone that somebody leaves, and `AccountClock` picks the zone of each day; `logicalDay`, `dayRange` and `days` are called as before. `get` also returns `pastZones`, a list of `{ until, zone }` with the oldest first. A copy of a person's data holds these zones, and they go with the account.
- `accountDays(preferences, dayStart)` from `@shivaedev/identity/accountDays.ts` gives a page the same days as the server, with `dayOfMoment`, `boundsOfDay` and `zoneOfDay`. `zoneOfMoment(preferences, moment)` gives the zone for the time beside an entry, and `PastZone` is the schema of one past zone.

### Breaking

- Remove `localOwner`, `machineTokens` and `machineTokenMigration`, the sign-in for an app that one person runs on their own computer; an app that needs them stays on the last version or carries the code itself.
- An app that registers `accountPreferencesStore` needs one more table, also when nobody changes a time zone, because every read of the preferences asks for the past zones. Add a migration with the next free number that runs `pastZonesMigration` from `@shivaedev/identity/server/pastZonesMigration.ts`, such as `0008_past_zones.ts` with `export { pastZonesMigration as default } from "@shivaedev/identity/server/pastZonesMigration.ts";`. Existing rows and days stay as they are. An app without account preferences changes nothing.

## 0.71.3 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.2 to 0.23.0.

## 0.71.2 - 2026-12-24

### Changed

- Update `@shivaedev/access` from 0.10.1 to 0.10.2.
- Update `@shivaedev/contract` from 0.79.0 to 0.79.1.
- Update `@shivaedev/errors` from 0.25.0 to 0.25.1.
- Update `@shivaedev/http` from 0.22.1 to 0.22.2.
- Update `@shivaedev/rate-limit` from 0.11.1 to 0.11.2.
- Update `@shivaedev/sql` from 0.72.0 to 0.72.1.

## 0.71.1 - 2026-12-24

### Changed

- `resolveGrant` of `OauthGrants` returns the person with `providerAccounts`, which are read when somebody asks for them.
- When your own session provider returns a user without `providerAccounts`, only a request that asks for the accounts fails. The log names what is missing.

## 0.71.0 - 2026-12-24

### Added

- People can sign in with Google. Write `providers: ["google"]` in `defineAuth` and set `GOOGLE_SIGN_IN_CLIENT_ID` and `GOOGLE_SIGN_IN_CLIENT_SECRET`; without them the app runs and does not offer it. A confirmed address reaches the account that is already there. An account whose address nobody confirmed is never reached.
- The account client has `signInWith`, `addSignIn` and `signInOffers`, and the `Account` module has `removeSignIn`, which keeps the last way to sign in.

### Fixed

- Somebody without a password can delete their account. They enter their email address, and sign in again first when the last time is more than a day ago.

### Breaking

- Better Auth's `/link-social` needs a confirmed address and the password. An account without one needs a sign-in from the last day. Use `addSignIn` of the account client, which takes the password.
- An `AccountDeletion` of your own gets `{ email, password }` in `delete`, where only one of the two is set, in place of the password.
- A `SessionProvider` of your own sets `recentSignIn: true` on the user of a new session. Without it, somebody who has no password cannot delete their account.
- A `SessionPolicy` of your own that names `authTables` also needs `account.idToken`.

## 0.70.0 - 2026-12-24

### Added

- The `Account` module has a `profile` query and a `copyLink` command. `copyLink` answers an address at which the host gives out the person's data, once and within five minutes. A new password ends an address that is still open.
- `receivesNoMail(email)` from `@shivaedev/identity/receivesNoMail.ts` says whether an address, such as a guest's, belongs to nobody who reads mail.
- `UserDirectory` has `addresses(ids)`, which answers the email addresses of those people by id. Guests and people who left are not in it. Delete a loop that walks the whole list of accounts to find a few addresses.

### Fixed

- A changed or reset password also deletes the person's rows that are marked with `owner(schema, { device: true })`, so a lost phone gets no more notifications.
- An account's export and deletion accept a column that refers to an owned row with `on delete cascade`, because PostgreSQL deletes it with that row. Its table needs an owner mark on a column of its own, and a key of several columns needs `not null` on all of them. Any other such column is still refused by name.

### Breaking

- `accountData(auth).exportAccount` is gone. Place `DataSection` and delete your own export, or open the address that `copyLink` answers.
- A `SessionPolicy` of your own that names `authTables` also needs `account`, `verification` and `user.emailVerified`.

## 0.69.0 - 2026-12-24

### Added

- Strangers can try an app with one press, without an address or a password. Name `guests` in `defineAuth`, make their first data with `prepareGuest` of `betterAuthMount`, and start one with `startGuest` from `@shivaedev/identity/client/startGuest.ts`. `createGuest` of `UserProvisioning` makes people for them to meet, and `asUser` from `@shivaedev/identity/server/asUser.ts` acts as one of them.

### Breaking

- An own implementation of `UserDirectory` needs `accountHolders(ids)`, which answers which of the ids belong to people who are not guests, and one of `UserProvisioning` needs `createGuest(name)`.

## 0.68.0 - 2026-12-24

### Added

- `UserDirectory` has `user(id)` and `signUpsSince(time)`.

### Breaking

- An own implementation of `UserDirectory` needs the two new methods.

## 0.67.1 - 2026-12-24

### Changed

- Update `@shivaedev/access` from 0.10.0 to 0.10.1.
- Update `@shivaedev/contract` from 0.76.0 to 0.77.0.
- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.
- Update `@shivaedev/http` from 0.22.0 to 0.22.1.
- Update `@shivaedev/rate-limit` from 0.11.0 to 0.11.1.
- Update `@shivaedev/sql` from 0.70.0 to 0.70.1.

## 0.67.0 - 2026-12-24

### Breaking

- `signIn` of `accountClient` takes no `callbackURL`. Better Auth reloaded the page to go there, and on a phone that could lose the new session before it was stored. Delete the `callbackURL` of your sign-in form and pass `useSessionRecheck()` as its `onSuccess`; the app then goes on to the page the person came for.

## 0.66.0 - 2026-12-23

### Added

- `continuedSignIn` from `@shivaedev/identity/client/adapters/continuedSignIn.ts` lets a sign-in of your own, such as one with a username, lead on to the question of a waiting program.

### Changed

- The log line `RPC defect` carries the redacted cause. The annotation `rpc.defect` is gone; read the cause of the line instead.

### Fixed

- Somebody who connects a program and stays longer than ten minutes on the sign-in page is signed in. Before, the right password was refused. Take `oauthProviderClient()` out of your auth client for this, because it still sends the expired request.

### Breaking

- `/api/auth/oauth2/public-client` answers 404. Delete a call of `client.oauth2.publicClient` and use `consentPage` of `@shivaedev/mcp`, which shows the program's name.

## 0.65.0 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.3 to 0.76.0.
- Update `@shivaedev/sql` from 0.68.3 to 0.69.0.

## 0.64.3 - 2026-12-23

### Changed

- When a sign-in form cannot reach the server, it now says "The server could not be reached. Check your connection and try again." When the server answers with an error that has no sentence of its own, the form says "That did not work. Try again in a moment." Both used to say "The account could not be reached."
- A sign-up with an email address that already has an account now ends with "Sign in instead."

### Fixed

- Somebody who uses only the widgets of an installed app stays signed in. Since identity stopped renewing sessions on queries and commands, a phone that sent only those was signed out seven days after the app itself was last open. A request with a bearer renews its session again; a request with a cookie still leaves that to the auth route.

## 0.64.2 - 2026-12-23

### Changed

- Update `@shivaedev/changes` from 0.18.0 to 0.18.1.
- Update `@shivaedev/contract` from 0.75.1 to 0.75.2.
- Update `@shivaedev/sql` from 0.68.1 to 0.68.2.

## 0.64.1 - 2026-12-23

### Changed

- Update `@shivaedev/changes` from 0.17.0 to 0.18.0.
- Update `@shivaedev/contract` from 0.75.0 to 0.75.1.
- Update `@shivaedev/sql` from 0.68.0 to 0.68.1.

## 0.64.0 - 2026-12-23

### Fixed

- `pnpm admin:create` works on a developer's machine without `PUBLIC_URL` and `NODE_ENV`. Anywhere else it still names the setting that is missing.

### Breaking

- `accountDeletion` is gone, because the sessions that `betterAuthMount` returns bring the deletion with them. A server without `webHost` takes the Layer from `mounted.sessions.accountDeletion`.
- `SessionMemory` uses the browser when nothing else is given, and `browserSessionMemory` is no Layer any more. Delete `Effect.provide(browserSessionMemory)` around `recallSession`, `rememberSession` and `forgetSession`. `forgetSession` also removes the stored answers.

## 0.63.1 - 2026-12-23

### Changed

- While the session storage or the database is away, a signed-in call fails with the same words as every other outage, "The service is unavailable. Try again later." or the app's own `wording.unavailable`, instead of "Authentication is temporarily unavailable".

## 0.63.0 - 2026-12-23

### Added

- `accountClient(client)` from `@shivaedev/identity/client/account.ts` turns an application's Better Auth client into the commands of its account pages: sign up, sign in and sign out, send the confirmation again and confirm with a token, change the name, the password and the email address, and ask for and use a reset link. A form hook such as React's `useCreate` takes each one directly. A refusal shows its own sentence at the field that it is about, and carries its `code` for an application with words of its own. Passwords are `Redacted`.
- The answer to a sign-up says whether the person is signed in. In a browser, the body of an auth answer keeps `token: null` where there is no session; a token itself is still removed.
- each call of `accountClient` and every other `authCall`, such as a sign-in or a password change, counts in contract's `runningCommands` until the host answers or the person gives up, so Reload for a new version and the restart of an installed app wait for it. Delete a wrapper of your own that calls `commandRuns()` around it.
- People see the AI clients they connected and disconnect one with the ready module `ConnectedClients`, from `@shivaedev/identity/ConnectedClients.ts`. Your app keeps only the page.

### Changed

- `advanced: { database: { validateSchema: true } }` in your auth options does nothing that a start does not do already. Delete it.
- A changed password signs out the person's other devices, also when an application calls Better Auth's `changePassword` itself and leaves out `revokeOtherSessions`. The device that made the change stays signed in with the new session of the answer. Update `@shivaedev/react` and `@shivaedev/contract` with it, so that an open page connects again with that session.
- A changed password disconnects the person's AI clients, as a reset already did.
- In an app where no role grants `AssignRoles`, `UserDirectory.deleteUser` refuses to delete the last person who holds `DeleteUsers`, with `LastRoleAssigner`. Delete your own check for this.

### Fixed

- Somebody who uses the app in a browser every day stays signed in. Before, they were signed out seven days after they signed in: when a query or command was the first request after a day, it renewed the session, and the browser never got the new cookie.
- `defineSeed` runs in a new app without `PUBLIC_URL`. It writes only to a local database, so it is always a development process.
- a deleted account leaves no count of its own deletion attempts behind.
- In an app without roles whose Better Auth user has a field called `permissions`, the values of that field no longer count as permissions. Before, a person who could write the field could open every door that asks for a permission. An app with roles was not affected.
- The Sessions page of the admin area works in an application that gives Better Auth's tables or columns names of its own. Before, it always said that authentication is unavailable.
- When the stored sessions cannot be read or ended, the server's log shows why.

### Breaking

- `changeEmail` from `@shivaedev/identity/client/changeEmail.ts` is gone. Call `accountClient(client).changeEmail`, with the password in `Redacted.make`. Its failure is a refusal with a `code`, not an `AuthFailure`.
- The limits on sign-in attempts are always on, and `AUTH_RATE_LIMIT_ENABLED` is gone. Delete the line from `.env.example` and from each deployment. A test kit that signs in more often than the limits allow sets `rateLimit: { customRules: { "/**": false } }` in the Better Auth options that it mounts.
- `OauthGrants.list(userId)` gives each client's `name` and `connectedAt` with its `clientId` and `scopes`, newest connection first, so a page can show them. It takes no `limit` and `offset` any more.
- `userProfiles`, its `UserProfile` types and `profiles` of `betterAuthMount` are gone; `UserDirectory` is the one place that answers names. Replace `userProfiles(mounted.profiles, ids)` with `(yield* UserDirectory).names(ids)`, with `UserDirectory` from `@shivaedev/identity/server/UserDirectory.ts`. A web server with `sessions`, in an app whose description names `auth: AppAuth` with roles, has it already. Only an app with its own host provides `betterAuthUserDirectory(AppAuth)` from `@shivaedev/identity/server/better-auth/userDirectory.ts`. It needs roles and does not know the picture.
- `UserDirectory.names` answers a `ReadonlyMap` from id to name instead of a list of `{ id, name }`, and takes any `Iterable` of ids, doubled ones too. Read one with `names.get(id)`, and delete the `Map` and the `Set` that you built around it. `AccountName` is gone.
- `authCall` takes only the call. An app's own refusal code from a hook now arrives as `UNKNOWN`, and the error in the failure's `cause` carries the `code` and the `message`. Remove the second argument; `AuthFailureWithCodes` and `AuthFailure.withCodes` go with it.
- `defineAuth` and `betterAuthMount` refuse a `database` in the Better Auth options, because auth always lives in the PostgreSQL that `SqlClient` is connected to. Remove the option.
- A new password from a reset link always ends every session and disconnects every AI client, since a thief may hold one. Remove `emailAndPassword.revokeSessionsOnPasswordReset`.
- Import `SignInPolicy` from `@shivaedev/identity/server/better-auth/signInGate.ts` instead of `server/better-auth/adapters/signInGate.ts`.
- `betterAuthMount` and `accountDeletion` take `SqlClient` and no longer a rate limit `Store`, also when the Better Auth options bring their own database.
- The `roles` that `betterAuthUserDirectory`, `accountDeletion` and `accountRoleSeed` take need `holders`, so an object `{ grants, Role }` that you made by hand no longer compiles. Pass the role set from `roleSet` itself. The last person who may delete users is protected without a change to your roles.

## 0.62.0 - 2026-12-23

### Changed

- A failed role seed and a failed sign-in check are logged with their cause as it is, and the host masks it where it writes the line, as it does for every line. A server that mounts auth without the platform host masks its own log.
- A call to `/rpc` that is refused for where it comes from gets the same problem document as every other refusal, instead of plain text.
- An app that starts with a wrong entry in `nativeOrigins` is told which entry it is and how to write it.

### Fixed

- A person whose auth email could not be sent can ask for it again at once. Until now the failed try counted as sent, so the next request within the window was accepted and sent nothing.
- The sweep of expired sessions uses the session table and column names of your auth declaration.
- A person who sets a new password through the reset link also disconnects every AI client they had connected, just as it ends their sessions. Until now a client that somebody else had connected with the old password stayed in.
- An operator who looks for a person finds all their calls: an operation with a `subject` now carries `user.id` in the trace and `userId` in its logs, as the other guarded operations do. When somebody works on another person's data, both name the one who acts. A refused attempt has the `user.id` too.

### Breaking

- `permissionRoute` is gone. Give the data a contract whose operations carry `permissionMiddleware`.
- `sweepExpiredSessions` takes the auth declaration. Write `sweepExpiredSessions(AppAuth)`.
- `accountSubject` is gone. Use `delegatedSubject` and answer in its service who may act for whom.
- `betterAuthMount` has no `onPasswordReset` and `server/better-auth/PasswordReset.ts` is gone. If your app used it to call `revokeAllClients`, delete that code: the mount does it. For anything else, use Better Auth's own `emailAndPassword.onPasswordReset` in the options of `defineAuth`.
- `requireAccess` and `@shivaedev/identity/server/requireAccess.ts` are gone. Call `requirePermission(record.ownerId === user.id ? UseTools : UseTools.any)` with the user of `SessionUser`.
- `permissionMiddleware(UseTools)` takes the permission and makes the check; there is no class and no name to write. Replace `class ToolsPermission extends permissionMiddleware<ToolsPermission>()("app/ToolsPermission", UseTools) {}` with `permissionMiddleware(UseTools)` where the class was used, and `permissionLayer(ToolsPermission)` with `permissionLayer(UseTools)`. A check of `UseTools` and one of `UseTools.any` are different checks. `SessionsPermission` and the file `sessionPermissions.ts` are gone; import `ManageSessions` from `@shivaedev/identity/roles.ts`.

## 0.61.0 - 2026-12-22

### Added

- `UserDirectory` has `roles()`, the role names of the app's auth declaration.
- `authTestDatabase` has `omitRoleColumn`. It removes the role column, so a story can start from a database that did not store roles yet.

### Fixed

- An app that serves MCP with sign-in starts in development without `PUBLIC_URL`. `betterAuthMount` gives Better Auth the development address `http://127.0.0.1:5173` for calls outside a request.
- A failed account role seed and a failed sign-in policy check now reach the application's log. Both lines carry the redacted reason, the request id and the trace of the sign-in. Before, writing the line failed and nobody saw it.

### Breaking

- your own `UserDirectory` implementation needs `roles`: `roles: () => Effect.succeed(AppAccess.Role.literals)`.
- Nothing checks an idle connection every 30 seconds any more. The session and the guard's own rule (a permission, an account permission, a delegation rule) are checked before each update of a live query. Somebody who was signed out on another device keeps seeing what is already on the screen until the next change, the next request or the return to the tab, and never gets anything newer. A `stream()` that a handler writes itself is checked at its start and then runs until one side ends it: a stream that must notice an ended session asks for it itself.
- `revalidateStream`, `recheckSession`, `currentSessionContext`, `SocketSession`, `makeSocketSession`, `revalidateSession`, `SessionSnapshot`, `SubjectRecheck` and `socketMonitor` are gone. A custom authentication middleware pipes its effect through `recheckEachUpdate(rpc, userId, lookup)` from `server/recheckEachUpdate.ts`, also under `appHost`: without it a live query keeps the access it started with.
- `signIn` of `betterAuthMount` takes only `accounts`, which is required; `rule` and `recheckInterval` are gone. Write a rule of your own as an Effect in the mount's `databaseHooks.session.create.before` and fail it with `{ code, message }` to refuse a sign-in. It runs at sign-in only, so revoke the sessions of a person who loses access later.
- `defineAuth` refuses `basePath` at compile time, because every client of the platform reaches auth at `/api/auth`. Remove the option.
- `authQuery` is gone, with `@shivaedev/identity/client/adapters/authQuery.ts`. Use `authSession` to read the session and `authCall` for every other call to the Better Auth client.
- `@shivaedev/identity/server/better-auth/clientIpHeaders.ts` is now `@shivaedev/identity/server/better-auth/setClientAddress.ts`.
- `withBearerSessions`, `hasSessionCookie` and `sessionHeaders` moved from `@shivaedev/identity/server/better-auth/adapters/bearerSessions.ts` to `@shivaedev/identity/server/better-auth/bearerSessions.ts`, and `cookieSessionResponse` to `@shivaedev/identity/server/better-auth/adapters/cookieSessionResponse.ts`.

## 0.60.0 - 2026-12-22

### Breaking

- An open stream always checks its session again every 30 seconds, which was the default. `streamRevalidationInterval` is gone from `SessionPolicy` and `localOwner`, and `makeSocketSession()` and `revalidateSession(check)` take no interval. Delete the setting and the argument.

## 0.59.0 - 2026-12-22

### Breaking

- With the OAuth provider plugin, `betterAuthMount` serves only the addresses that an app which connects needs: `/oauth2/authorize`, `/oauth2/consent`, `/oauth2/continue`, `/oauth2/introspect`, `/oauth2/public-client`, `/oauth2/register`, `/oauth2/revoke` and `/oauth2/token`. The addresses that manage clients and consents, `/oauth2/userinfo` and `/oauth2/end-session` answer with HTTP 404, and of the JWT plugin only `/jwks` is served. Delete the `disabledPaths` that closed them by hand, and call `auth.api` on the server where you need one.

## 0.58.0 - 2026-12-22

### Changed

- Behind `TRUSTED_PROXY`, the host compares a page's Origin with `X-Forwarded-Proto` and `X-Forwarded-Host` as they are written, so the proxy must pass on the Host that the browser sent, without an added `:443`. A phone app, a listed frontend and a caller without an Origin are no longer refused when these headers are missing or hold more than one value.

### Breaking

- `betterAuthMount` serves only the Better Auth addresses that the declaration needs and answers every other one with HTTP 404. Without `emailAndPassword` the password, email-change and reset addresses are closed, and without a provider the social sign-in addresses are. Every other plugin that you declare keeps its own addresses. Delete the `disabledPaths` that closed password, account-linking or admin addresses by hand.
- `preset: "provider-only"` is gone. Delete it: an application that declares only `socialProviders` gets the same closed addresses. The preset also removed provider tokens from new accounts and turned the account cookie off. An application that wants no stored tokens removes them in `databaseHooks.account`.
- No application serves the Better Auth admin plugin's addresses, `/link-social`, `/unlink-account`, `/list-accounts`, `/account-info`, `/get-access-token`, `/refresh-token`, `/verify-password` or `/ok` any more. Call `auth.api` on the server instead.
- `server/trustedProxyRanges.ts` is gone. Ask `trustedProxyPeer(trustedProxy)` from `server/adapters/local.ts` whether an address is a trusted proxy.

## 0.57.1 - 2026-12-22

### Changed

- Update `@shivaedev/contract` from 0.69.2 to 0.70.0.

## 0.57.0 - 2026-12-22

### Added

- `@shivaedev/identity/server/better-auth/define.ts` exports `DeclaredOptions`, the Better Auth options an auth declaration accepts, for functions that are generic over them.

### Fixed

- The declaration of `defineSeed` no longer names `@effect/sql-pg`, which identity does not depend on. In an install where that package did not resolve from identity, the compiler read the services a seed still needs as `any` and refused to run the seed.

### Breaking

- The `better-auth` and `@better-auth/oauth-provider` peers move from 1.7.29 to 1.7.30. Install both at 1.7.30.
- An auth declaration's options no longer accept `session.cookieCache`. Sessions are read from PostgreSQL on every request, so a revoked session is refused at its next one. Delete the line, usually `session: { cookieCache: { enabled: false } }`; Better Auth keeps the cache off without it.
- An auth declaration's options no longer accept `secondaryStorage`, because sessions live in PostgreSQL and nowhere else. Delete the option; people whose sessions were kept only there sign in again.
- A function generic over the declaration's options constrains them with `TOptions extends DeclaredOptions` instead of `Omit<BetterAuthOptions, "secret" | "trustedOrigins">`.

## 0.56.1 - 2026-12-21

### Changed

- Update `@shivaedev/http` from 0.17.0 to 0.18.0.

## 0.56.0 - 2026-12-21

### Changed

- the auth route's span no longer records the visitor's address in `auth.rate_limit.address`; `auth.rate_limit.address_source` stays.

### Breaking

- `LastRoleAssigner`'s `userId` is marked sensitive, so a client receives it as `<redacted>`. A client that showed or compared that id uses the id of the user it asked to change instead. An application RPC that declares a public `userId` in an operation that can fail with `LastRoleAssigner` fails at startup with `SensitiveFieldConflict`; mark that field sensitive too.

## 0.55.8 - 2026-12-16

### Fixed

- A session lookup that is cancelled while the server shuts down ends as cancelled. Better Auth no longer logs it as an `INTERNAL_SERVER_ERROR` with "Pinned connection was released". A query that fails before the cancellation is still logged, also when the server shuts down right after it.

## 0.55.7 - 2026-12-15

### Changed

- Update `@shivaedev/contract` from 0.68.0 to 0.69.0.

## 0.55.6 - 2026-12-15

### Changed

- Update `@shivaedev/contract` from 0.67.0 to 0.68.0.

## 0.55.5 - 2026-12-14

### Fixed

- Declaring `nativeOrigins` no longer refuses requests to the auth route that carry no session: OAuth clients from other origins register and get their tokens, and login providers that post their answer reach the callback.

## 0.55.4 - 2026-12-14

### Fixed

- `sessionCredentialPlugin` clears no stored credential when a session check carried none. Such a check could wipe a sign-in saved while a slow storage was still clearing, and a login that a locked iPhone reads as missing.

## 0.55.3 - 2026-12-14

### Changed

- Update `@shivaedev/contract` from 0.66.3 to 0.67.0.

## 0.55.2 - 2026-12-14

### Fixed

- `UserDirectory.list`, and the admin Users page that reads it, list the first page of users in a database whose user ids are `uuid`.

## 0.55.1 - 2026-12-13

### Changed

- Update `@shivaedev/access` from 0.8.0 to 0.8.1.
- Update `@shivaedev/contract` from 0.66.2 to 0.66.3.
- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/http` from 0.16.2 to 0.16.3.
- Update `@shivaedev/rate-limit` from 0.9.7 to 0.9.8.
- Update `@shivaedev/sql` from 0.63.0 to 0.63.1.

## 0.55.0 - 2026-12-10

### Added

- `permissionRoute(...permissions)` admits a caller holding any of the permissions it is given.

## 0.54.0 - 2026-12-09

### Added

- without an `origin` option, the mount's `sessions.origin` admits the configured `PUBLIC_URL` origin and requests without an Origin, or, without `PUBLIC_URL` in development and tests, the host's own loopback authority and requests without an Origin.
- `requirePermission(permission)` from `@shivaedev/identity/server/requirePermission.ts` checks the session user's grants inside a handler. Permission middleware and `permissionRoute` run this same check before the handler, and the middleware runs it again at every stream recheck.
- `requireAccess(permission, ownerId)` from `@shivaedev/identity/server/requireAccess.ts` enforces record ownership for the session user through `requirePermission`: the `own` grant for the owner, its `any` override for anyone else.

### Breaking

- an app lists its browser origins once, as `{ allow, missing, sameOrigin? }` options on `betterAuthMount(auth, { origin })`; the mount builds the `trustedOrigins` policy it returns on `sessions.origin`, and Better Auth's CSRF and callback checks trust the same `allow` list. The declaration's Better Auth options no longer accept `trustedOrigins`. To migrate, delete `trustedOrigins` from the options you pass to `defineAuth` (and from any `Omit<BetterAuthOptions, "secret">` constraint, which becomes `Omit<BetterAuthOptions, "secret" | "trustedOrigins">`), move the options of the `trustedOrigins({ allow, missing, sameOrigin })` call you put on `SessionPolicy.origin` into the mount's options as `origin: { allow, missing, sameOrigin }`, and provide `mounted.sessions` as the `SessionPolicy` instead of spreading it beside your own `origin`. An app whose policy was `PUBLIC_URL`'s origin with `missing: "allow"`, or in development `sameOrigin: true` with an empty list, can drop `origin` entirely: that is the mount's default. A sibling or callback origin that only Better Auth trusted before now goes in the `allow` list, which also gives it credentialed CORS and RPC admission.
- `nativeTrustedOrigins` is removed from `server/better-auth/adapters/bearerSessions.ts`. Delete the call and list the browser origins it combined in the mount's `origin` options; the mount adds the declaration's `nativeOrigins` to Better Auth's trusted origins itself.
- `hasPermission(user, permission)` is removed from identity. Replace it with `hasPermission(user.permissions, permission)` from `@shivaedev/access/permission.ts`, the one rule that permission middleware, `requirePermission` and the role set use.
- `@shivaedev/identity/permission.ts` is renamed to `@shivaedev/identity/permissionMiddleware.ts`; change the import path of `permissionMiddleware`.
- `RoleTables["roles"]` now picks `grants` and `Role` from the access policy instead of `hasPermission` and `Role`. A hand-built value passes the role set itself, or supplies `grants(role)`.

## 0.53.1 - 2026-12-08

### Changed

- Update `@shivaedev/contract` from 0.66.0 to 0.66.1.

## 0.53.0 - 2026-12-08

### Added

- `OriginRequest` from `@shivaedev/identity/server/origin.ts` has an optional `trustedProxy`, which `transportOriginRequest` fills from `HostClientAddress`, so a custom `OriginPolicy` can read it. `originRequest(headers, rpc, remoteAddress, trustedProxy)` takes it as an optional fourth argument.

### Breaking

- `TrustedOriginsOptions.sameOrigin` from `@shivaedev/identity/server/trustedOrigins.ts` is now `true` and no longer takes `trustedProxy`. Replace `trustedOrigins({ ..., sameOrigin: { trustedProxy } })` or `sameOrigin: {}` with `sameOrigin: true`, and delete the app's own `TRUSTED_PROXY` read that fed it. Same-origin trust now follows the proxy trust of the host's `HostClientAddress`, which `appHost` provides from `TRUSTED_PROXY`, so the forwarded authority is admitted only from that peer. Outside `appHost`, nothing is trusted unless the app provides `HostClientAddress`, so only direct loopback HTTP is admitted.
- `betterAuthMount`, and `provisionAdmin` with it, read the public origin through `publicOrigin`, so a deployment without `PUBLIC_URL` now fails at startup with a configuration error naming it instead of trusting loopback origins. Set `PUBLIC_URL` to the app's public URL wherever the host or `pnpm admin:create` runs as a deployment. Development and test processes without it keep the loopback defaults.

## 0.52.0 - 2026-12-08

### Added

- The session provider in `betterAuthMount`'s `sessions` gives every session a `user.providerAccounts` Effect. It reads Better Auth's `listUserAccounts` with the same credential selection and sign-in policy as the session, and only when a handler yields it, so `authenticatedUserWithProviderAccountsLayer()` works with `...mounted.sessions` and no account lookup of the application's own.

### Breaking

- `defineAuth` returns its options without a `secret` key, so spreading `AppAuth.options` into new options for `betterAuthMount` types the mounted Better Auth instance from those options instead of `Auth<never>`. Delete any `const { secret: _secret, ...options } = AppAuth.options` strip and spread `AppAuth.options` directly.
- `betterAuthMount` no longer returns `admittedSessions`. Spread `mounted.sessions` into `SessionPolicy` and delete the `provider: mounted.admittedSessions(getSession, listUserAccounts)` entry and any `adapters/` module that only fed Better Auth's `auth.api` lookups to it; the mount's provider already reads both and applies the sign-in policy and bearer selection.
- `@shivaedev/identity/server/adapters/betterAuthSessions.ts` is removed, with `betterAuthSessions`, `GetSession`, `GetProviderAccounts` and `SessionWithProviderAccounts`. Mount Better Auth with `betterAuthMount` and spread `mounted.sessions` into `SessionPolicy`. A provider other than Better Auth implements `SessionProvider` from `server/session.ts` as an Effect `get(headers)`; for provider accounts, its sessions match `ProviderAccountsSessionShape`.
- `@shivaedev/identity/server/better-auth/adapters/admittedSessions.ts` is removed, and `mountedSessions` from `server/better-auth/adapters/mountedSessions.ts` now takes `(auth, gate, bearerSessions, roles?)`. Use `mounted.sessions` instead of either.
- Import `TrustedOriginsOptions` from `@shivaedev/identity/server/trustedOrigins.ts`, beside `trustedOrigins`, instead of from `server/origin.ts`.

## 0.51.0 - 2026-12-08

### Changed

- application `databaseHooks` and other work inside an auth request now run under an `Http.fetchRoute` span, a child of the HTTP server span.

### Breaking

- import `HostClientAddress` from `@shivaedev/http/server/HostClientAddress.ts` instead of `@shivaedev/identity/server/HostClientAddress.ts`. Its id is now `@shivaedev/http/HostClientAddress`; `appHost` still provides it from its configuration.
- import `clientAddress`, `clientIpHeaderConfig`, `ClientAddress` and `ClientAddressOptions` from `@shivaedev/http/server/clientAddress.ts` instead of `@shivaedev/identity/server/clientAddress.ts`.
- import `TrustedProxy`, `proxyAddresses`, `proxyMatches` and `ipAddress` from `@shivaedev/http/server/adapters/trustedProxy.ts` instead of `@shivaedev/identity/server/adapters/trustedProxy.ts`, and `proxyRanges` and `addProxyAddress` from `@shivaedev/http/server/adapters/proxyRanges.ts` instead of `@shivaedev/identity/server/adapters/proxyRanges.ts`.
- `betterAuthMount` no longer reads `TRUSTED_PROXY` or `AUTH_CLIENT_IP_HEADER` itself. Its routes serve Better Auth through `fetchRoute` and resolve the client address, for session addresses and auth rate limiting, from the host's one `HostClientAddress`, which `appHost` provides from its `trustedProxy` and `AUTH_CLIENT_IP_HEADER`. An auth mount served outside `appHost` provides `HostClientAddress` itself; without it every request uses its connection peer address.
- `mountSettings` from `server/better-auth/mountSettings.ts` reads neither `TRUSTED_PROXY` nor `AUTH_CLIENT_IP_HEADER`, and its result no longer has `clientIpHeader` or `trustedProxy`. Resolve a request's client address through `HostClientAddress` instead.
- auth routes read request bodies within `HttpIncomingMessage.MaxBodySize`, which `appHost` provides from `maxBodySize` or `MAX_BODY_SIZE`, and answer a larger body 413 before Better Auth runs. An auth mount served outside `appHost` provides `MaxBodySize` itself; without it every auth request with a body, such as sign-up and sign-in, is answered 413.

## 0.50.0 - 2026-12-08

### Breaking

- `betterAuthMount` no longer takes `clientIp: "railway"`. On Railway, set `AUTH_CLIENT_IP_HEADER=x-real-ip` with `TRUSTED_PROXY=100.64.0.0/10`, as `@shivaedev/deploy`'s `webService` already does; auth then reads `X-Real-IP` and ignores client-sent `X-Forwarded-For`.
- `betterAuthMount` no longer takes `hardening`, so an email change always requires the account's current password. Send `password` with every `change-email` request, as `changeEmail(client)` already does.
- `betterAuthMount` no longer takes `enabledPaths`, so the `provider-only` preset closes all of its endpoints. To keep an endpoint, leave out the preset and close the others in the Better Auth options' `disabledPaths`.
- `requestTracingLayer` no longer takes `header`; request ids are read from `x-request-id`. Send the caller's id in that header.
- `accountData` no longer takes a user reference as its second argument; the coverage check reads the user table from the auth declaration's `user.modelName`. Name the user table there.
- `withHardening` moves from `server/better-auth/adapters/hardening.ts` to `server/better-auth/adapters/withHardening.ts`; import it from the new path. It no longer takes a second argument, and `BetterAuthHardeningOptions` is removed. Call `withHardening(options)`.
- `providerOnlyOptions` from `server/better-auth/adapters/providerOnlyOptions.ts` no longer takes `enabledPaths`. Call `providerOnlyOptions(options)`.
- `mountSettings` from `server/better-auth/mountSettings.ts` no longer takes `clientIp`; it reads `AUTH_CLIENT_IP_HEADER`. Call `mountSettings(options)`.

## 0.49.0 - 2026-12-08

### Breaking

- with `nativeOrigins` declared, the mounted auth route admits a request of any method only over loopback or the host's trusted proxy, the transport `/rpc` admits, and refuses any other with 403. It reads the proxy trust from `HostClientAddress`, which `appHost` provides to every application route. A native client that reached `/api/auth` some other way now receives 403; serve the host behind loopback or set its trusted proxy.
- `HostClientAddress` moved from `@shivaedev/server/HostClientAddress.ts` to `@shivaedev/identity/server/HostClientAddress.ts`, so the auth mount reads the host's proxy trust. Change the import path.
- `betterAuthMount` reads the Better Auth secret only from `BETTER_AUTH_SECRET`. The declaration's options no longer accept `secret`, and passing it fails to compile. Remove `secret` from `defineAuth({ options })` and set `BETTER_AUTH_SECRET`; a story supplies it through the `ConfigProvider` it gives the mount. Applications that set `BETTER_AUTH_SECRET` change nothing. A function typed over the declaration's options, such as `appAuth<const TOptions extends BetterAuthOptions>(options: TOptions)`, or a value typed as `BetterAuthOptions`, no longer compiles with `defineAuth` or `betterAuthMount`. Constrain it to `Omit<BetterAuthOptions, "secret">` instead.

## 0.48.0 - 2026-12-07

### Added

- `DeleteUsers` (`users.delete`) in `@shivaedev/identity/roles.ts`, and `UserDirectory.deleteUser(userId)`, which needs `AccountDeletion`. Under the same transaction lock as `assignRole` it refuses to delete the final holder of `AssignRoles` with `LastRoleAssigner`, fails with `NotFound` for a missing user, and otherwise erases the person in one transaction exactly as their own account deletion does: hand-over, owned rows, auth rows, then the user, role and session announcements after commit.
- `clientIpHeaderConfig` reads `AUTH_CLIENT_IP_HEADER` with its `x-forwarded-for` default, and `ClientAddressOptions` types `clientAddress`'s settings.
- `clientAddress({ trustedProxy, clientIpHeader })` from `@shivaedev/identity/server/clientAddress.ts` resolves a request's client address from the transport peer and trusted forwarding headers. It removes forwarding headers that an untrusted peer sent.
- `DirectoryUser` carries an optional `username` when the application's Better Auth options include the `username` plugin, in the spelling the user chose. `UserDirectory.list` returns it for users who have one.

### Changed

- account self-deletion runs through the same erasure as `UserDirectory.deleteUser` and now also announces the person's `roleKeys` item after commit.
- `identity.account.delete` refuses the final holder of `AssignRoles` with `PreconditionFailed` while another user exists, so a person cannot leave the remaining users with no one who can assign roles. The only remaining user may still delete their account. The guard applies when the declaration given to `accountDeletion` has `roles`, which `accountDeletion(AppAuth)` passes for a `defineAuth` declaration with roles, and it takes the same transaction lock as `assignRole` and the Users page's delete.

### Breaking

- the `AccountDeletion` port gains `erase(user)`, and `UserDirectory` gains `deleteUser`. Another implementation of either port adds them.

## 0.47.0 - 2026-12-07

### Added

- `AccountClock.days(account, { from, to })` returns a window of the account's logical days with each day's UTC bounds, and `table(alias)` hands those bounds to SQL as a typed `values` fragment, so a trend query groups a `timestamptz` column by the same logical day `logicalDay` answers, including across DST changes, without re-reading the timezone or the day start. A window over 366 days or running backwards fails with the new `DayWindowLimit`.

## 0.46.0 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

### Breaking

- The account module's `identity.account.delete` command now takes `{ password: Redacted<string> }`; the JSON on the wire is unchanged. Clients wrap the typed password with `Redacted.make(password)` from `effect` before they send it. A form built with `useCreate(client.delete, ...)` holds the field as a `Redacted<string>`: start it at `Redacted.make("")`, give the input `Redacted.value(field.value)` and call `field.onChange(Redacted.make(event.target.value))`.
- `AccountDeletion.delete` takes a `Redacted<string>` password, and `MachineTokens.resolve`, returned as `machines` by `localOwner`, takes a `Redacted<string>` token. Wrap the value with `Redacted.make` where it arrives. The password and token are unwrapped only where they are verified or hashed. A deletion with a wrong or correct password puts neither value into a span name, attribute or event, or into a log line.

## 0.45.4 - 2026-12-07

### Changed

- the account data export span `BetterAuth.profileExport` is now `Identity.profileExport`, so package-level spans start with their package name while service operations keep `Service.operation`. Update trace queries, dashboards and alerts that match the old name.
- `sessionPermissions` reads the provider's session reply through Effect's `HttpClientResponse.schemaBodyJson`, so a reply that is not JSON fails with `HttpClientError` instead of `Cause.UnknownError`. Its error type is now `HttpClientError | SchemaError | Forbidden`. Mounted auth routes still answer such a reply with 503 Authentication is temporarily unavailable.

## 0.45.3 - 2026-12-07

### Changed

- Update `@shivaedev/rate-limit` from 0.8.7 to 0.8.8.
- Update `@shivaedev/sql` from 0.58.0 to 0.59.0.

## 0.45.2 - 2026-12-07

### Fixed

- `defineSeed`'s SQL client now carries the application client's snake_case to camelCase name transforms, so application services and repositories that `run` evaluates read and write their rows as they do in the host.

## 0.45.1 - 2026-12-07

### Changed

- Update `@shivaedev/access` from 0.7.2 to 0.7.3.
- Update `@shivaedev/contract` from 0.59.3 to 0.59.4.
- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.
- Update `@shivaedev/rate-limit` from 0.8.5 to 0.8.6.

## 0.45.0 - 2026-12-07

### Breaking

- The `better-auth` and `@better-auth/oauth-provider` peers move from 1.7.23 to 1.7.29. Install both at 1.7.29. Better Auth 1.7.29 no longer runs `update.after` database hooks when the update matched no row, so an application's `session.update.after` hook given to `betterAuthMount` does not run for a session refresh that loses its row to a sign-out elsewhere; a hook that guarded against a `null` row can drop the guard. A `verification.create.before` or `verification.update.before` hook that returns `false` now stops Better Auth from sending the code or link.

## 0.44.5 - 2026-12-06

### Changed

- Update `@shivaedev/access` from 0.7.1 to 0.7.2.
- Update `@shivaedev/changes` from 0.14.1 to 0.14.2.
- Update `@shivaedev/contract` from 0.59.2 to 0.59.3.
- Update `@shivaedev/errors` from 0.15.0 to 0.15.1.
- Update `@shivaedev/rate-limit` from 0.8.3 to 0.8.4.
- Update `@shivaedev/service` from 0.9.2 to 0.9.3.
- Update `@shivaedev/sql` from 0.56.0 to 0.57.0.

## 0.44.4 - 2026-11-22

### Changed

- Update `@shivaedev/contract` from 0.59.1 to 0.59.2.

## 0.44.3 - 2026-11-22

### Changed

- A custom session provider whose user lacks a field `SessionUser` requires, such as `emailVerified`, or carries one of the wrong type, fails the request with `AuthUnavailable` instead of a defect. This holds for every boundary that serves the session user: `AuthenticatedUser`, `AuthenticatedUserWithProviderAccounts`, permission middleware and routes, subject resolvers and `mcpRoutes`. The host logs one error per request that names each such field without its value; the person stays signed in and operations behind `Authenticated` alone keep working.

## 0.44.2 - 2026-11-21

### Changed

- Update `@shivaedev/access` from 0.7.0 to 0.7.1.
- Update `@shivaedev/contract` from 0.59.0 to 0.59.1.
- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.
- Update `@shivaedev/rate-limit` from 0.8.1 to 0.8.2.

## 0.44.1 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.58.0 to 0.59.0.

## 0.44.0 - 2026-11-21

### Fixed

- The account `delete` command works when the auth declaration configures `secondaryStorage`. It previously failed on the `verification` table, which Better Auth does not create there. Inside its transaction it now revokes the person's sessions in `secondaryStorage` as Better Auth does, so none of them resolves a user afterwards, with or without `storeSessionInDatabase`. It records Better Auth's revoked-before time, which alone ends a session created before the deletion, and deletes the listed sessions whether the store's client returns JSON text or parsed values. It also deletes the email codes of their exact address kept there.

### Breaking

- `AccountClock` is a global service that answers for any account: `logicalDay(account, instant?)` and `dayRange(account, day)` take the account id first and read that account's saved timezone on each call, and the Layer requires `AccountPreferencesStore` and `AccountDayStart` instead of `Subject`. Replace `clock.logicalDay()` with `clock.logicalDay((yield* Subject).id)` and `clock.dayRange(day)` with `clock.dayRange((yield* Subject).id, day)`, and move the clock's Layer from `requestServices` to `services`, for example `AccountClock.layer.pipe(Layer.provide(Layer.succeed(AccountDayStart, 240)), Layer.provideMerge(accountPreferencesStore))`. Both methods now fail with `AuthUnavailable` when the account's preferences cannot be read, where the old clock failed its request Layer's construction, and `dayRange` keeps its `SchemaError` for a `day` that is not an ISO calendar date. A defined module's operation, a job, and a native handler whose contract declares a subject or identity middleware carry `AuthUnavailable` with nothing to add; a native contract without either adds `rejections: { AuthUnavailable }` to the query.

## 0.43.0 - 2026-11-21

### Added

- The account `delete` command admits three attempts per person in ten seconds, the budget Better Auth gives `/change-email`, through `@shivaedev/rate-limit`, and refuses a further attempt with `TooManyRequests`, which a form hook shows as a notice.
- `SessionUser` carries `emailVerified`, whether the signed-in person has confirmed their email address. An operation reads it from the session lookup Platform already makes, so it learns the flag with no second session read, and a `defineSeed` run reads the seeded persona's stored flag. An account that has not confirmed reads `false`; the first lookup after the person follows the confirmation link reads `true`.

### Breaking

- `accountDeletion` requires a rate-limit `Store` from `@shivaedev/rate-limit/Store.ts`. An application whose registrations provide none adds one to one registration's `ports`, such as `ports: memoryStore` with `memoryStore` from `@shivaedev/rate-limit/memoryStore.ts`.
- `SessionUserSchema`, `SessionUserValue` and `UserSessionShape` require `emailVerified: boolean`. A custom session provider adds `emailVerified` to the `user` it returns, and a test fixture that builds a `SessionUser` value or a provider's session user adds the field too, such as `Effect.provideService(SessionUser, { email, emailVerified: true, id, name })`. A provider without it still compiles, because `SessionPolicy.provider` requires only `user.id`: every operation behind `AuthenticatedUser`, `AuthenticatedUserWithProviderAccounts`, permission middleware, a subject resolver or `mcpRoutes` then fails as a defect when it reads the session user, while the person stays signed in. Operations behind `Authenticated` alone keep working. An application on Better Auth changes nothing, because Better Auth always supplies the field.

## 0.42.0 - 2026-11-21

### Added

- `Account` from `@shivaedev/identity/Account.ts` deletes the signed-in person's account through its `identity.account.delete({ password })` command. It confirms the current password with the declaration's configured verifier, then runs the application's hand-over, erases the person's owned rows and deletes their auth rows in one transaction, so a failure anywhere leaves them able to sign in with every row in place. Register it as `module: Account` with `services: accountDeletion(AppAuth)` from `@shivaedev/identity/server/better-auth/accountDeletion.ts`; an application that hands rows over to other people passes its hand-over service, written with `defineService` and providing `handOver(userId)`, as `accountDeletion(AppAuth, { handOver: HandOver })` and provides `HandOver.layer`. Browser code imports the client contract from `@shivaedev/identity/generated/Account.ts`.

### Breaking

- The mount closes Better Auth's `/delete-user` and `/delete-user/callback`, even when the options enable `user.deleteUser`, and the admin plugin's `/admin/remove-user`. An application that deleted accounts through `/delete-user` with a `user.delete.before` hook moves the hook's body into a hand-over service's `handOver(userId)` operation, passes that service to `accountDeletion`, registers the `Account` module and calls `identity.account.delete({ password })` from its client instead of Better Auth's `deleteUser`. An application that removed users through `/admin/remove-user` has no HTTP route for it any more; the person deletes their own account with the command.

## 0.41.0 - 2026-11-21

### Breaking

- The account preferences plugin moves to a browser-safe path and a new name. Replace `import { preferencesClient } from "@shivaedev/identity/server/better-auth/preferencesClient.ts"` with `import { preferencesPlugin } from "@shivaedev/identity/client/preferencesPlugin.ts"` and call `preferencesPlugin()` where you called `preferencesClient()`. Its header names come from `accountPreferenceHeaders` in `@shivaedev/identity/accountPreferenceHeaders.ts`.

## 0.40.0 - 2026-11-21

### Added

- `accountData(declaration, reference?)` from `@shivaedev/identity/server/better-auth/accountData.ts` exports and erases a person's data from the owned models the host reports through sql's owner marks. `exportAccount(userId)` returns the person's auth profile, linked accounts and sessions without credentials, plus each owned model's rows of theirs encoded through its JSON variant, so a server-only field never appears. `eraseOwnedRows(userId)` deletes every owned row of the person inside the caller's transaction, in an order computed from PostgreSQL's foreign keys between the owned tables, and fails with `OwnedTableCycle` naming the tables before it deletes anything when `RESTRICT` or `NO ACTION` keys form a cycle. `check` fails with `UncoveredUserColumns` naming each `{ schema, table, column }` whose foreign key points at the auth user or an owned model's owner column but which is neither an owned model's owner column, `ON DELETE SET NULL`, nor part of Better Auth's tables; export and erase run it first. Without the host's `collectRepositoryModels` all three fail with `OwnedModelsUncollected`, naming the missing Layer, instead of passing with nothing owned.
- identity's account preferences mark their id as owner, so they are exported and erased with the person's other owned rows.

### Breaking

- `accountExport(registrations, reference?)` from `server/accountExport.ts`, `UserDataExport`, `UserExportTable` and `UserExportReference` from `server/userDataExport.ts`, `checkUserDataExports` and `UnregisteredUserExportTables` from `server/account-export/check.ts` are removed, and `betterAuthUserDataExport(options, schema)` from `server/better-auth/userDataExport.ts` becomes `profileExport(options, schema)` from `server/better-auth/profileExport.ts`, which returns the export Effect alone and which `accountData` includes as `account`. To migrate, mark each domain model's owner field with `owner` from `@shivaedev/sql/owner.ts`, give a table the application reads only through raw SQL a repository on a model with an owner mark so the host reports it, delete the per-domain registrations, and call `accountData(AppAuth)` in their place: `exportAccount` replaces `exportUser` and returns `{ account, owned }` instead of one entry per domain, and `check` replaces the registration check. Pass a customized user reference as `accountData`'s second argument instead of `accountExport`'s.

## 0.39.0 - 2026-11-21

### Added

- The auth declaration names a bundled native client's origins once, in `defineAuth({ nativeOrigins, options })`. From that list the mount installs Better Auth's signed bearer plugin, adds the origins to Better Auth's `trustedOrigins` (a list, a function or the default), returns them on `mounted.sessions.nativeOrigins` for `SessionPolicy`, and the session origin check admits them beside the `origin` policy. Wildcards, patterns, `null` and URLs with paths fail the mount at startup with a config error.
- `localOwner({ nativeOrigins, owner, roles })` takes the same list for a local-owner host, refuses the same malformed origins at start and puts the list on its `sessions`, so the session origin check, the RPC guard, CORS and the RPC socket upgrade admit it.
- `SessionPolicy` has an optional `nativeOrigins` field typed by the branded `NativeOrigins` schema from `@shivaedev/identity/server/NativeOrigins.ts`, so only a validated list reaches it.
- `SessionCredential` from `@shivaedev/identity/client/SessionCredential.ts` is a credential port for clients that keep their own session token, such as a bundled native shell. Like `SessionMemory`, it has `read`, `write` and `clear` Effects that fail with `SessionCredentialUnavailable`; the application supplies one Layer over its shell's secure storage. `sessionCredentialPlugin(layer)` from `@shivaedev/identity/client/adapters/sessionCredentialPlugin.ts` is a Better Auth client plugin that sends the stored credential as `Authorization: Bearer` with `credentials: "omit"`, stores the `set-auth-token` header after sign-in and clears the credential on sign-out or a signed-out session check. An answer changes the stored credential only when its request carried the one stored now, so a session check sent before sign-in that answers after it keeps the new credential. `storedCredential` answers the stored credential for `makeClient`'s `bearerToken`, so the socket sends the current one each time it connects.

### Breaking

- `betterAuthMount`'s `bearerSessions` option is removed. Move its `origins` into the declaration: replace `betterAuthMount(AppAuth, { bearerSessions: { origins } })` with `betterAuthMount({ ...AppAuth, nativeOrigins: origins })`, or name `nativeOrigins` in `defineAuth`. Remove those origins from Better Auth's `trustedOrigins` and from the `trustedOrigins({ allow })` session policy, and spread `mounted.sessions` into `SessionPolicy`.
- `localRpcGuard(effect, trustedProxy)` from `@shivaedev/identity/server/adapters/local.ts` takes no native origin list; it reads `SessionPolicy.nativeOrigins`. Drop the third argument. `admittedSessions(gate, storage, bearer)` from `@shivaedev/identity/server/better-auth/adapters/admittedSessions.ts` takes a boolean instead of `{ origins }`. The `BearerSessionsOptions` type is removed.

## 0.38.3 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.56.0 to 0.57.0.

## 0.38.2 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.55.0 to 0.56.0.

## 0.38.1 - 2026-11-21

### Changed

- Update `@shivaedev/contract` from 0.54.1 to 0.55.0.

## 0.38.0 - 2026-11-21

### Added

- `defineAuth({ options, roles, defaultRole })` from `server/better-auth/define.ts` is the one place an application states its Better Auth options, its role set and its default role, and it refuses at compile time a default role the role set does not declare. The mount, the demo seed, the user directory, role assignment, the account role seed and the new admin step all take it.
- `provisionAdmin(declaration, role)` from `server/better-auth/provisionAdmin.ts` is the whole create-admin command. It reads `ADMIN_EMAIL`, `ADMIN_NAME` (default `Administrator`), `ADMIN_PASSWORD` and `DATABASE_URL`, finds or creates the user and assigns the role, so running it again for the same address keeps that account and its password instead of failing. It refuses an `ADMIN_PASSWORD` outside the declaration's `emailAndPassword.minPasswordLength` and `maxPasswordLength` (defaults 8 and 128), an empty or unset one included, with `AdminPasswordLength` before anything is stored, and an existing account whose address is not verified with `UnverifiedAdminEmail`, leaving its role unchanged.
- a mount whose declaration names no `database` opens Better Auth on the application's `SqlClient`, so callers no longer pass `database: yield* betterAuthDatabase()`.

### Breaking

- `betterAuthMount(options, { roles, defaultRole, ...host })` becomes `betterAuthMount(declaration, host)`: move the options, `roles` and `defaultRole` into `defineAuth({ options, roles, defaultRole })` and keep only host additions (`emails`, `databaseHooks`, `onPasswordReset`, `bearerSessions`, `roleSeed`, `hardening`, `signIn`, `clientIp`, `preset`, `enabledPaths`, `accountPreferences`) in the second argument. Drop `database: yield* betterAuthDatabase()` from the options; a mount without a `database` now requires `SqlClient`, so a story that relied on Better Auth's in-memory default passes `database: memoryAdapter({ account: [], session: [], user: [], verification: [] })`.
- `defineSeed({ auth, defaultRole, roles, users, run })` becomes `defineSeed(declaration, { users, run })`, and `SeedOptions` keeps only `users` and `run`.
- `betterAuthUserDirectory(access, options)` becomes `betterAuthUserDirectory(declaration)`.
- `assignRole(access, userId, role, options)` becomes `assignRole(declaration, userId, role)`; trusted code with only a role set and default tables passes `{ roles }`.
- `accountRoleSeed(access, role, accounts, options)` becomes `accountRoleSeed(declaration, role, accounts)`.
- `seedUsers(seedOptions)` becomes `seedUsers(declaration, { users, run })`, matching `defineSeed`.
- `assertBetterAuthSchema(options, { defaultRole })` becomes `assertBetterAuthSchema(declaration)`; pass the auth declaration, or `{ options, defaultRole }` where no role set exists.
- `migrateBetterAuth(options, { defaultRole })` becomes `migrateBetterAuth(declaration)`, and `authTestDatabase`'s `migrate` follows it; pass the auth declaration, or `{ options, defaultRole }`.
- `generateBetterAuthMigration(options, { defaultRole })` becomes `generateBetterAuthMigration(declaration)`; pass the auth declaration, or `{ options, defaultRole }`.
- `UserProvisioning`'s `findOrCreateUser` also returns `emailVerified`; another implementation of the port returns whether the found or created account's address is verified.

## 0.37.0 - 2026-11-21

### Breaking

- import from `@shivaedev/identity/client/changeEmail.ts` instead of `@shivaedev/identity/client/adapters/changeEmail.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/accountPreferencesMigration.ts` instead of `@shivaedev/identity/server/adapters/accountPreferencesMigration.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/currentSessionContext.ts` instead of `@shivaedev/identity/server/adapters/currentSessionContext.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/machineTokenMigration.ts` instead of `@shivaedev/identity/server/adapters/machineTokenMigration.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/trustedOrigins.ts` instead of `@shivaedev/identity/server/adapters/trustedOrigins.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/trustedProxyRanges.ts` instead of `@shivaedev/identity/server/adapters/trustedProxyRanges.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/SeedOptions.ts` instead of `@shivaedev/identity/server/better-auth/adapters/SeedOptions.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/assertSchema.ts` instead of `@shivaedev/identity/server/better-auth/adapters/assertSchema.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/assertSeedDatabase.ts` instead of `@shivaedev/identity/server/better-auth/adapters/assertSeedDatabase.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/clientIpHeaders.ts` instead of `@shivaedev/identity/server/better-auth/adapters/clientIpHeaders.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/closeRoleEndpoints.ts` instead of `@shivaedev/identity/server/better-auth/adapters/closeRoleEndpoints.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/columnDrift.ts` instead of `@shivaedev/identity/server/better-auth/adapters/columnDrift.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/defineSeed.ts` instead of `@shivaedev/identity/server/better-auth/adapters/defineSeed.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/migrate.ts` instead of `@shivaedev/identity/server/better-auth/adapters/migrate.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/migrations/generate.ts` instead of `@shivaedev/identity/server/better-auth/adapters/migrations/generate.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/mount.ts` instead of `@shivaedev/identity/server/better-auth/adapters/mount.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/mountSettings.ts` instead of `@shivaedev/identity/server/better-auth/adapters/mountSettings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/preferencesClient.ts` instead of `@shivaedev/identity/server/better-auth/adapters/preferencesClient.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/routeHandler.ts` instead of `@shivaedev/identity/server/better-auth/adapters/routeHandler.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/storedRoleOptions.ts` instead of `@shivaedev/identity/server/better-auth/adapters/storedRoleOptions.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/tables.ts` instead of `@shivaedev/identity/server/better-auth/adapters/tables.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/userDataExport.ts` instead of `@shivaedev/identity/server/better-auth/adapters/userDataExport.ts`, which moved out of `adapters/`.
- import from `@shivaedev/identity/server/better-auth/userDirectory.ts` instead of `@shivaedev/identity/server/better-auth/adapters/userDirectory.ts`, which moved out of `adapters/`.

## 0.36.0 - 2026-11-20

### Added

- `forgetSession` also wipes the stored query results when its Layer supplies contract's `QueryStorageProvider`, so a signed-out answer, another user, a passed expiry and `session.signOut` clear them with the memory.

### Changed

- every `Unauthorized` it raises says "Sign in to continue", as access's `unauthorized()` does, instead of "Authentication required". A request from an origin the session policy refuses says "Open this application from its own address to continue." and the server logs a warning that names the refused origin and the RPC. A user without a stored role is told "Your account has no role yet. Ask an administrator to assign one.", a missing user "This user no longer exists." and a missing session "This session has already ended."

### Fixed

- Sign-ups, profile changes, sign-ins and sign-outs made through a Better Auth mount now announce identity's `userKeys` and `sessionKeys`, so open users and sessions lists refresh without a reload. A mount created inside `transact` announces on that transaction's commit and a rollback announces nothing; a startup mount announces right after Better Auth's own commit. Applications need no hooks of their own, and their own Better Auth hooks keep running.
- `sweepExpiredSessions` announces `sessionKeys.list` when it removes expired sessions.

### Breaking

- code that compared the message of identity's `Unauthorized`, `Forbidden` or `NotFound` with the old text branches on the tag instead.

## 0.35.0 - 2026-11-20

### Added

- `SessionMemory` in `client/SessionMemory.ts` is the port for the last verified session on a device, with `recallSession`, `rememberSession` and `forgetSession`, the one wipe behind sign-out, another user, a signed-out answer and a passed expiry. It keeps the user id, the session id, the permissions and the session's expiry, never a credential. `browserSessionMemory` in `client/adapters/browserSessionMemory.ts` stores it in `localStorage`.

## 0.34.2 - 2026-11-20

### Changed

- Update `@shivaedev/contract` from 0.50.0 to 0.51.0.

## 0.34.1 - 2026-11-20

### Changed

- Update `@shivaedev/access` from 0.6.5 to 0.6.6.
- Update `@shivaedev/contract` from 0.49.0 to 0.50.0.
- Update `@shivaedev/errors` from 0.13.1 to 0.14.0.
- Update `@shivaedev/rate-limit` from 0.6.14 to 0.6.15.
- Update `@shivaedev/sql` from 0.51.0 to 0.52.0.

## 0.34.0 - 2026-11-20

### Added

- `delegatedSubject({ service, refusal, deny })` from `@shivaedev/identity/subject.ts` declares a delegation once, and a module names it as its `subject`. On each call whose subject is not the actor, the guard asks the application's rule, the service with that id in the host's `services`, `allows({ subject, module, operation, kind })` with `CurrentViewer` set to the actor, where `kind` is `read` for queries and streams and `write` for commands; `false` fails the call with the declared refusal before the handler runs. Streams ask again at every recheck, and a delegated live query's changes stream also asks before each update it sends. A host that serves such a module without the service is rejected by the compiler and fails to start with `DelegationRuleMissing`, naming the service.

### Changed

- Require Effect 4.1.4 and its matching platform packages.

### Breaking

- `SubjectResolver` has a third operation, `delegated(rule, deny)`. A host that provides its own `SubjectResolver` instead of `subjectResolverLayer()` adds it, or switches to `subjectResolverLayer()`.

## 0.33.0 - 2026-11-19

### Added

- the subject guard reads `x-platform-subject` from each call's own RPC message and falls back to the transport header, so existing Node clients that set it on the WebSocket upgrade keep working. It reads no other header from the message; the session, Origin, cookies and authorization stay bound to the transport.

## 0.32.3 - 2026-11-18

### Changed

- Update `@shivaedev/contract` from 0.46.0 to 0.47.0.

## 0.32.2 - 2026-11-18

### Changed

- Update `@shivaedev/changes` from 0.12.0 to 0.13.0.
- Update `@shivaedev/contract` from 0.45.0 to 0.46.0.
- Update `@shivaedev/rate-limit` from 0.6.11 to 0.6.12.
- Update `@shivaedev/sql` from 0.48.0 to 0.49.0.

## 0.32.1 - 2026-11-18

### Changed

- Update `@shivaedev/contract` from 0.44.0 to 0.45.0.
- Update `@shivaedev/rate-limit` from 0.6.10 to 0.6.11.
- Update `@shivaedev/sql` from 0.47.0 to 0.48.0.

## 0.32.0 - 2026-11-11

### Breaking

- `AccountPreferences` moved from `@shivaedev/identity/accountPreferences.ts` to `@shivaedev/identity/AccountPreferences.ts`, and `Sessions` from `@shivaedev/identity/sessions.ts` to `@shivaedev/identity/Sessions.ts`. Both are now modules built with `defineModule`, and both files are server code. Register them with `module: AccountPreferences` or `module: Sessions` in an `AppModule`, or serve them with `moduleHandlers(Sessions)` from `@shivaedev/contract/moduleHandlers.ts`, for example as admin's `sessions` handlers. `accountPreferencesHandlers` (`@shivaedev/identity/server/accountPreferencesHandlers.ts`) and `sessionsHandlers` (`@shivaedev/identity/server/better-auth/sessionsHandlers.ts`) are removed.
- Browser code imports the client contracts `AccountPreferences` from `@shivaedev/identity/generated/AccountPreferences.ts` and `Sessions` from `@shivaedev/identity/generated/Sessions.ts`.
- `AccountPreferenceValues`, `AccountTimezone` and `accountPreferenceKeys` moved from `@shivaedev/identity/accountPreferences.ts` to `@shivaedev/identity/accountPreferenceValues.ts`. `SignedInSession`, `SessionCursor` and `SessionListInput` moved from `@shivaedev/identity/sessions.ts` to `@shivaedev/identity/signedInSessions.ts`, which also exports the sessions collection as `sessionKeys`. The `SessionList` schema is now the `SessionList` type there: replace `typeof SessionList.Type` with `SessionList`.
- `identity.sessions.list` takes its success from what the operation returns, so `next` travels as an encoded `Option` instead of a nullable cursor; deploy the browser and the server together.

## 0.31.2 - 2026-11-11

### Changed

- Update `@shivaedev/access` from 0.6.2 to 0.6.3.
- Update `@shivaedev/changes` from 0.11.1 to 0.12.0.
- Update `@shivaedev/contract` from 0.43.5 to 0.44.0.
- Update `@shivaedev/errors` from 0.11.0 to 0.12.0.
- Update `@shivaedev/rate-limit` from 0.6.9 to 0.6.10.
- Update `@shivaedev/service` from 0.9.0 to 0.9.1.
- Update `@shivaedev/sql` from 0.46.4 to 0.47.0.

## 0.31.1 - 2026-11-10

### Changed

- Update `@shivaedev/contract` from 0.43.4 to 0.43.5.

## 0.31.0 - 2026-11-08

### Changed

- The `authTestDatabase` readouts `roleColumn`, `sessionIpAddresses`, `sessions`, `userRoles` and `users` decode their rows and fail with `SchemaError` when a row does not match.

### Breaking

- Move `@shivaedev/identity/server/better-auth/signInGate.ts` to `@shivaedev/identity/server/better-auth/adapters/signInGate.ts`, `@shivaedev/identity/server/better-auth/revokeUnadmitted.ts` to `@shivaedev/identity/server/better-auth/adapters/revokeUnadmitted.ts` and `@shivaedev/identity/server/better-auth/admittedSessions.ts` to `@shivaedev/identity/server/better-auth/adapters/admittedSessions.ts`; update imports to the new paths.

## 0.30.6 - 2026-11-08

### Changed

- Update `@shivaedev/contract` from 0.43.3 to 0.43.4.
- Update `@shivaedev/rate-limit` from 0.6.7 to 0.6.8.
- Update `@shivaedev/service` from 0.8.2 to 0.9.0.
- Update `@shivaedev/sql` from 0.46.3 to 0.46.4.

## 0.30.5 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.2 to 0.43.3.

## 0.30.4 - 2026-11-07

### Changed

- Update `@shivaedev/rate-limit` from 0.6.6 to 0.6.7.
- Update `@shivaedev/sql` from 0.46.2 to 0.46.3.

## 0.30.3 - 2026-11-07

### Changed

- Update `@shivaedev/contract` from 0.43.1 to 0.43.2.
- Update `@shivaedev/rate-limit` from 0.6.5 to 0.6.6.
- Update `@shivaedev/service` from 0.8.1 to 0.8.2.
- Update `@shivaedev/sql` from 0.46.1 to 0.46.2.

## 0.30.2 - 2026-11-07

### Changed

- Update `@shivaedev/access` from 0.6.0 to 0.6.1.
- Update `@shivaedev/changes` from 0.11.0 to 0.11.1.
- Update `@shivaedev/contract` from 0.43.0 to 0.43.1.
- Update `@shivaedev/errors` from 0.10.0 to 0.10.1.
- Update `@shivaedev/rate-limit` from 0.6.4 to 0.6.5.
- Update `@shivaedev/service` from 0.8.0 to 0.8.1.
- Update `@shivaedev/sql` from 0.46.0 to 0.46.1.

## 0.30.1 - 2026-11-07

### Changed

- Update `@shivaedev/rate-limit` from 0.6.3 to 0.6.4.
- Update `@shivaedev/sql` from 0.45.0 to 0.46.0.

## 0.30.0 - 2026-11-06

### Added

- Carry the exact trusted-origin allow-list with the session origin policy and admit declared sibling origins through the HTTP RPC transport guard.

## 0.29.2 - 2026-11-06

### Changed

- Update `@shivaedev/rate-limit` from 0.6.2 to 0.6.3.
- Update `@shivaedev/sql` from 0.44.0 to 0.45.0.

## 0.29.1 - 2026-11-06

### Changed

- Update `@shivaedev/contract` from 0.41.0 to 0.42.0.

## 0.29.0 - 2026-11-06

### Breaking

- Generated query subscriptions return their initial authorized value. Raw subscription consumers handle `Result`; session revocation still ends established subscriptions.
- Import the client IP adapter from `server/better-auth/adapters/clientIpHeaders.ts` instead of `server/better-auth/adapters/clientIp.ts`.

## 0.28.0 - 2026-11-05

### Breaking

- Import `AccountClock` from `server/account-clock/service.ts` and `AccountPreferencesStore` from `server/account-preferences/service.ts`. Register `accountPreferencesStore` from `server/account-preferences/store.ts` instead of `AccountPreferencesStore.layer`; it supplies the yielded preferences repository while retaining one SQL-backed Layer to provide.
- Import `accountRoleSeed` from `server/better-auth/adapters/accountRoleSeed.ts` and `currentSessionContext` from `server/adapters/currentSessionContext.ts`; their signatures and behavior are unchanged.
- Import `permissionRoute` from `server/adapters/permissionRoute.ts` and pass an Effect handler instead of a request callback: `permissionRoute(permission)(handlerEffect)`. Yield `HttpServerRequest.HttpServerRequest` in the handler to read the request. Register the returned Effect directly with `HttpRouter`; import `permissionLayer` from `server/permissionLayer.ts`.

## 0.27.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together. `localOwner` and `machineTokens` require `SecureRandom` and `Digest` from `effect/crypto` instead of `Crypto`; the server host provides both.

## 0.26.3 - 2026-11-05

### Changed

- Update `@shivaedev/contract` from 0.37.0 to 0.38.0.

## 0.26.2 - 2026-11-05

### Changed

- Update `@shivaedev/contract` from 0.36.1 to 0.37.0.
- Update `@shivaedev/rate-limit` from 0.5.2 to 0.5.3.
- Update `@shivaedev/sql` from 0.40.0 to 0.41.0.

## 0.26.1 - 2026-11-04

### Changed

- Update `@shivaedev/rate-limit` from 0.5.1 to 0.5.2.
- Update `@shivaedev/sql` from 0.39.0 to 0.40.0.

## 0.26.0 - 2026-11-04

### Added

- `betterAuthMount` accepts `{ clientIp: "railway" }` to select `X-Real-IP` for session addresses and auth rate limiting, ignoring `X-Forwarded-For` and overriding `AUTH_CLIENT_IP_HEADER`. Forwarded addresses still require a peer allowed by `TRUSTED_PROXY`; otherwise, or without `X-Real-IP`, the connection address is used.

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.25.0 - 2026-11-04

### Added

- Auth emails accept per-kind `windows` overrides, falling back to the existing `window` and its one-minute default.
- Declare local demo personas with `defineSeed`: find or create password users, assign their application roles and run an Effect as each user. Non-local database URLs are refused before connecting.
- Provision password users through `UserProvisioning` and `betterAuthUserProvisioning`, reusing accounts by email without replacing their profile or password.
- Compose domain-owned user data export registrations into one typed account export. Check PostgreSQL foreign keys before exporting and report user-referencing tables that have no registration.
- Register Better Auth profile, linked-account and session data for export without passwords or authentication tokens.

### Fixed

- Preserve Better Auth email continuations in the app link's `callbackURL`, accepting only continuations on the configured app route's origin.
- Expire auth test sessions relative to the Effect clock so controlled-clock stories agree with session sweeps and the auth provider.
- Enable native Better Auth database joins by default so interrupted session lookups release PostgreSQL queries without fallback join console errors or account ids. Explicit `advanced.database.joins` options still take precedence.

## 0.24.0 - 2026-11-04

### Added

- store account timezone, locale and units through authenticated preference contracts. Browser sign-in capture preserves subsequent edits.
- provide an account clock with a configurable local day start and DST-aware logical days and half-open day ranges.

### Breaking

- import `AccountDayStart` and `LogicalDay` from `@shivaedev/identity/server/account-clock/settings.ts`. `server/AccountClock.ts` exports the service only.
- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.23.1 - 2026-11-04

### Changed

- Support externally migrated Better Auth tables as a transition to identity's frozen auth migrations. Run `assertBetterAuthSchema` before `betterAuthMount` at startup to refuse schema drift with typed diagnostics naming missing tables or columns.

## 0.23.0 - 2026-11-04

### Added

- Identity provides `selfSubject`, `accountSubject` and a branded `Subject` service. Services can read the session user independently of the account being acted on; delegated accounts require the permission's `any` grant.

## 0.22.1 - 2026-11-03

### Changed

- Update `@shivaedev/contract` from 0.33.0 to 0.33.1.
- Update `@shivaedev/rate-limit` from 0.3.1 to 0.3.2.
- Update `@shivaedev/sql` from 0.35.0 to 0.36.0.

## 0.22.0 - 2026-11-03

### Added

- Add `localOwner` for loopback applications to hand a process-local owner credential to their own client and resolve the owner through the existing session, viewer and permission middleware.
- Add PostgreSQL-backed scoped machine credentials with `machineTokenMigration` and `machineTokens`. Application access roles grant each scope's permissions; live lookups refuse revoked credentials on the next request and during open live-query revalidation. HTTP bearer and WebSocket first-frame authentication use the existing transports.

## 0.21.0 - 2026-11-03

### Breaking

- Move `signedInUser`, `signInAgain`, `passwordUser` and `storedProviderAccounts` from `@shivaedev/identity/server/better-auth/testing.ts` to `@shivaedev/test-kits/identity/adapters/betterAuth.ts`. Move `testUserEmail` and `signedSessionToken` from `@shivaedev/identity/server/better-auth/adapters/testingCredentials.ts` to `@shivaedev/test-kits/identity/adapters/testingCredentials.ts`. Add test-kits as a development dependency.

## 0.20.0 - 2026-11-03

### Added

- Browser client adapters expose Better Auth calls, queries and session reads as Effects, with typed failures and session permission decoding.
- Reject an undeclared `defaultRole` when mounting Better Auth with a role set. Startup fails with a typed `UndeclaredDefaultRole` error that names the role instead of assigning it to new users.
- `changeEmail` from `client/adapters/changeEmail.ts` wraps a Better Auth client with an Effect call that requires the current password and returns typed auth failures.
- Add the `UserDirectory` port for paged users, role reads and guarded assignments, and account names. Provide `betterAuthUserDirectory` with the application's role set, SQL Layer and Better Auth options to honour custom models and field mappings.
- Export `userKeys` and `roleKeys` from `@shivaedev/identity/users.ts`. Role assignments publish the affected user and role keys after commit.
- `passwordUser` accepts `passwordHash` to store a precomputed credential while sign-in still verifies the supplied password.
- Add the `betterAuthMount` provider-only preset to close email/password, magic-link and Better Auth admin HTTP endpoints, omit provider tokens from account writes and disable cookie caching. Apps can explicitly reopen individual preset endpoints with `enabledPaths`.
- Declare identity's refusal wire codes once and map policy denial to `SIGN_IN_REFUSED` and policy or account-role-seed failure to `AUTH_UNAVAILABLE` in `authCall`.
- Accept application code literals as `authCall`'s second argument, preserving database-hook and email-delivery codes in its closed failure union. `AuthFailure.withCodes` supplies a native schema for the extended union.

### Changed

- Publish declared command changes and recover failed publication through `CommandPublication`, preserving the committed command result and its bounded publication retries.
- `signedInUser`, `signInAgain` and `passwordUser` work with the mounted host's own auth without installing a testing plugin or creating another auth instance. Minted sessions run the mounted session hooks and account role seed.

### Fixed

- Describe authentication email recipients with their public `id`, `email` and `name` fields without exposing Better Auth's `User` type.
- Resolve OAuth grant subjects whose temporary ban has expired by Effect Clock. Active bans and bans without an expiry continue to refuse access.
- Mount Better Auth routes under the configured `basePath`, including session permissions and native session replacement.
- Return application email-delivery refusals from mounted HTTP requests even when Better Auth catches the delivery error internally.

### Breaking

- Remove `@shivaedev/identity/server/commandChanges.ts` and its `commandChanges(effect, rpc, payload)` export. Session, permission and tracing middleware no longer publish command changes. Remove command wrappers from custom authentication middleware and supply only the validated viewer and session. Applications using `appHost` get command publication automatically. Custom hosts compose `guardCommands(group)` and `commandGuardLayer(publishCommand)` from `@shivaedev/contract/CommandGuard.ts` with `publishCommand` from `@shivaedev/server/publishCommand.ts`; provide the changes publication port for the chosen transport.
- Consumers observing role assignments through the former `admin.users` change collection must read `userKeys.list` or `userKeys.item(userId)` from identity. Role readers can use `roleKeys.item(userId)`. Pass these typed keys through `readKeys` when subscribing directly to Reactivity.
- `signedInUser` and `signInAgain` require the native auth cookie, secret and base URL context instead of only the testing plugin's helpers. Pass the host's `mounted.auth` directly; remove the separate testing auth instance and its `testUtils()` plugin.
- Auth email messages carry `url` and every `token` as Effect `Redacted<string>`. Apps must use `Redacted.value(message.url)` and `Redacted.value(message.token)` when rendering email content or submitting tokens, and pass the wrapped values directly to redacted queue fields.
- Replace `OauthGrants.resolveSubject(userId, clientId)` with `resolveGrant(grantId, userId, clientId)`, which returns an optional `{ user, scopes }` containing current grant scopes. Custom service implementations must look up the exact grant and verify its user and client. For custom stores, assign each stored grant an immutable unique ID, preserve it when scopes change, and allocate a fresh ID after revocation. Keep existing Better Auth consent rows and their IDs; no database migration is required. Never reuse a deleted grant ID when importing stored grants. Token issuers must include the consent ID as `grant_id`; `betterAuthOauthProvider` and `mcpProvider` do this automatically.
- `userProfiles` takes a `UserProfileStorage` port instead of a Better Auth instance. Replace `userProfiles(mounted.auth, ids)` with `userProfiles(mounted.profiles, ids)`, or supply an Effect-based `findByIds` implementation. Its import path and profile result shape stay the same.
- `betterAuthMount` now waits for the auth context and its schema check during scoped acquisition, failing with `AuthUnavailable` and logging the redacted provider cause when either fails. Apply auth migrations before building the mount Layer, handle this typed startup failure, and remove application readiness wrappers.
- Auth email limits now use PostgreSQL exclusively and share one per-account, per-kind window across mounts and restarts. Apps configuring `betterAuthMount` with `emails` must provide their PostgreSQL Layer (`SqlClient` and `Reactivity`) to the mount and include `postgresMigration` from `@shivaedev/rate-limit/adapters/postgresMigration.ts` in their numbered migration loader before starting the app. Remove imports of the deleted `server/better-auth/emailWindow.ts` helper. Request rate limits still use the app's supplied store.
- `sessionKeyContext` and the `@shivaedev/identity/server/sessionKeys.ts` module are removed. Import `resolveChanges` from `@shivaedev/identity/server/resolveChanges.ts` instead. `resolveChanges` now returns the authorized subscription directly, instead of `{ subscription, context }`; pass that result to `subscribe`. Keep request-local identity for read policy and data filtering. Session-scoped queries declare ordinary reads without additional session keys, and shared keys may trigger policy checks for several accounts.
- Identity's session and permission middleware now supply `CurrentViewer` and validate sessions without authorizing reads. Custom hosts using these layers must install `ReadPolicyGuard` as above. Custom authentication middleware on the application host must provide `CurrentViewer` from the resolved session instead of calling `authorizeReads`; the host performs authorization. Stock `appHost` users need no configuration changes.
- Exhaustive `AuthFailureCode` mappings must add `SIGN_IN_REFUSED` and `AUTH_UNAVAILABLE`. Handle declared application codes in the extended union returned by calls that pass application code literals.

## 0.19.0 - 2026-11-02

### Added

- Identity provides the `OauthGrants` environment service and the `betterAuthOauthGrants` Layer from `@shivaedev/identity/server/better-auth/adapters/oauthGrants.ts`. List client grants, revoke one client or all clients, and resolve admitted subjects with live consent through this service.
- Identity exposes `currentSessionContext` to recheck an authenticated stream's session and refresh its existing `SessionUser` and `SessionUserWithProviderAccounts` services.

### Breaking

- The optional `@better-auth/oauth-provider` peer belongs to identity. MCP's Better Auth adapter uses identity's provider edge exports for resource configuration and discovery; core modules still require no optional peers.
- Import Better Auth integration modules from `@shivaedev/identity/server/better-auth/adapters/` instead of `server/better-auth/`: `mount.ts` (`betterAuthMount`, `BetterAuthMountOptions`), `bearerSessions.ts` (`BearerSessionsOptions`, `withBearerSessions`, `hasSessionCookie`, `sessionHeaders`, `cookieSessionResponse`), `clientIp.ts` (`PEER_IP_HEADER`, `clientIpHeaders`), `columnDrift.ts` (`authColumnDrift`), `closeRoleEndpoints.ts` (`closeRoleEndpoints`), `migrationPlan.ts` (`betterAuthMigrationPlan`, `authMigrationSql`), `tables.ts` (`AuthTableOptions`, `tables`), `migrate.ts` (`migrateBetterAuth`), `assertSchema.ts` (`assertBetterAuthSchema`, `BetterAuthSchemaDrift`) and `mountedSessions.ts` (`mountedSessions`). Their names and arguments stay the same; the old paths are removed.
- Import `generateBetterAuthMigration` from `@shivaedev/identity/server/better-auth/adapters/migrations/generate.ts` instead of `server/better-auth/migrations/generate.ts`.
- Import `localRpcGuard`, `localTransport`, `loopbackOnly`, `sameOrigin` and `trustedProxyPeer` from `@shivaedev/identity/server/adapters/local.ts`; `proxyRanges` and `addProxyAddress` from `server/adapters/proxyRanges.ts`; `TrustedProxy`, `proxyAddresses` and `proxyMatches` from `server/adapters/trustedProxy.ts`; and `trustedProxyRanges` from `server/adapters/trustedProxyRanges.ts`. The corresponding paths directly under `server/` are removed.
- Import `trustedOrigins` from `@shivaedev/identity/server/adapters/trustedOrigins.ts`. Keep `OriginPolicy`, `OriginRequest`, `TrustedOriginsOptions`, `originRequest` and `transportOriginRequest` imports at `server/origin.ts`.
- `mountRoutes` in `server/better-auth/mountRoutes.ts` is now a Layer that reads `AuthRouteHandler`. Use `betterAuthMount(...).routes` for Better Auth hosting. Custom integrations provide `AuthRouteHandler` with a `handle` Effect requiring `HttpServerRequest` and compose the `mountRoutes` Layer instead of calling `mountRoutes(auth, options)`.
- `clientIpHeaders(options)` now returns an Effect function taking only the web `Request`; provide the native `HttpServerRequest` service instead of passing it as the first argument. `loopbackOnly(effect)` now accepts and returns an Effect; replace `loopbackOnly(request => handler(request))(request)` with `loopbackOnly(handlerEffect)` and provide `HttpServerRequest` around it.
- Sign-in rate limits use the host's `@shivaedev/rate-limit` Store. Provide `memoryStore` once around the host, or migrate `rate_limit_windows` with `postgresMigration` and provide `postgresStore` to share budgets across processes. Better Auth still chooses rules and client-IP keys, but its `storage` and `customStorage` options are overridden; migrate custom storage to a Store implementation. Windows now expire from the first admitted attempt, and all mounts using the same store share their budget.
- Remove `server/better-auth/memoryRateLimit.ts`. Consumers importing it must provide a shared Store to `betterAuthMount` instead.

## 0.18.0 - 2026-11-02

### Added

- Accept the application's Better Auth options in role assignment, provider-account role seeds and admin Users handlers to follow custom table and column mappings. Existing calls retain the default mapping.
- Identity mounts expose `admitsUser(userId)` to check the current sign-in policy for authenticated users on other transports, without caching rule verdicts.

### Fixed

- Interrupting a session lookup, provider-account lookup or mounted Better Auth request cancels its pending PostgreSQL query. Transaction commit, rollback and connection cleanup still finish after cancellation.
- Present SQL interruption to Better Auth as a cancelled request so an interrupted session lookup does not log an internal server error.
- Compute command invalidation once with the resolved viewer and publish declared changes for optional-auth commands, including anonymous callers.
- Preserve the configured role column when mounting stored roles, generating role-aware migrations and checking the auth schema.
- Identity checks with a zero recheck interval start an independent rule lookup even while another check for the same account is pending.

### Breaking

- MCP's `betterAuthMcp` requires `admitsUser`. Pass `admitsUser: mounted.admitsUser` from `betterAuthMount` alongside `auth: mounted.auth`. Each MCP request refuses users denied by the identity sign-in policy; existing tokens follow admission changes on the next request.

## 0.17.0 - 2026-11-01

### Added

- Identity's `betterAuthMount` accepts `onPasswordReset`, an Effect callback that runs with the host's context and composes after Better Auth's native reset callback.
- React's `permissionGuard` accepts `hidden: true` to render TanStack Router's not-found page when a signed-in viewer lacks a required permission.

### Changed

- Identity operation spans use the `Identity` prefix, including `Identity.resolveSession` and `Identity.betterAuthSession`. Adjust trace queries that used `Platform` or `PlatformRpc` names.

### Breaking

- Identity reads `SessionPolicy` from the Effect environment. Import the service from `@shivaedev/identity/server/SessionPolicy.ts` and construct one `Layer.succeed(SessionPolicy, { origin, provider, roles, streamRevalidationInterval })`, omitting optional fields as needed. Replace `SessionPolicy<TSession>` annotations with `SessionPolicy["Service"]`; provider-specific types remain on `SessionProvider<TSession>`. Remove policy arguments from session middleware constructors, `resolveSession`, `withSessionUser`, `permissionLayer`, `permissionRoute`, session lookup, rechecks and stream revalidation; provide the policy Layer to the composed readers. Profiles and provider accounts are decoded at their middleware boundaries from the shared provider.
- Server's `appHost` `sessions` option accepts that Layer and supplies it to middleware, application routes, sockets and change subscriptions. Wrap the previous policy object in `Layer.succeed(SessionPolicy, policy)`. Remove the session-shape generic from host option and factory types, and remove the policy argument from `hostChanges` and `bearerSocketRpc`.
- Admin uses identity's `SessionPolicy` directly. Replace `AdminSessions` imports and Layers with the identity service, and provide the policy once through the host instead of separately to admin handlers and documents.
- MCP's `mcpRoutes` reads `SessionPolicy` from the environment. Remove its `sessions` option and the session-shape generic from `McpOptions`; `betterAuthMcp` now returns `sessions` as a policy Layer, which can be passed to the host or supplied to MCP routes with `HttpRouter.provideRequest(oauth.sessions)` when the host also serves cookie-authenticated RPC.

## 0.16.0 - 2026-11-01

### Added

- Wire Better Auth's four email callbacks through one `emails` mount option. Deliver typed account confirmation, email-change approval, new-address confirmation, password-reset and existing-account messages with application route links and decoded new addresses.
- Throttle email delivery attempts per account and message kind within a configurable, mount-local window that defaults to one minute.
- Generated starters wire typed, throttled auth emails and provide application confirmation and password-reset routes.

## 0.15.0 - 2026-11-01

### Added

- Applications supply Better Auth database hooks as Effects through `betterAuthMount`'s `databaseHooks` option. Mounted requests provide their services, tracing and interruption; typed failures carry an application code and message, and defects remain request defects.
- Identity exposes `signInAgain(auth, userId)` to mint a fresh test session for an existing user using the caller's Effect Clock and Better Auth's configured lifetime.
- Generated apps provide session renewal verbs for HTTP visitors and browser cookies after long story clock jumps.

### Changed

- The starter's app and cookie story kits start TestClock at the present by default so Better Auth's wall-clock endpoints accept minted sessions. Stories can still choose an explicit clock.

## 0.14.0 - 2026-10-31

### Fixed

- Signed-in test sessions expire after Better Auth's configured session lifetime on Effect's Clock, so stories set decades ahead stay signed in until that lifetime ends.

### Breaking

- `signedInUser(auth, fields)` returns an Effect instead of a Promise so session minting reads the caller's Clock. In Effect code, replace `yield* Effect.promise(() => signedInUser(auth, fields))` with `yield* signedInUser(auth, fields)`. At a Promise boundary, run it with `Effect.runPromise` or the application's Effect runtime.
- Stories that also call Better Auth's auth endpoints must start TestClock at the present or a future date, because those endpoints still use the wall clock.

## 0.13.0 - 2026-10-31

### Added

- Admin pages can declare a detail path under `route.detail`. `adminDocuments` and `adminPermissionGuard` use the registered page's permission for its list and detail paths.
- Identity permission layers accept native context keys for permission middleware.
- Generate frozen PostgreSQL auth migration modules containing checked-in SQL with no Better Auth runtime dependency. Check migrated databases against current auth options and report missing tables, fields, indexes, types and nullability changes.
- Generated applications ship frozen auth migrations, retain their Quality configuration, and include a PostgreSQL story that checks their current auth options for drift.
- Baseline entries accept an optional `reason`, preserved when debt is lowered or moved.
- Identity mounts accept a configured `accountRoleSeed` to grant a role to named provider accounts at boot and sign-in through the guarded `assignRole` path. The shared `ProviderAccounts` schema accepts empty lists for seeds while `AllowedAccounts` continues to require at least one account.

### Changed

- Generated applications declare their owner seed from `AUTH_OWNER_ACCOUNTS`, with empty and unset lists granting nothing.

### Fixed

- Generated apps use admin registration for permission layers and guard each admin document by its registered page.
- Execute live auth migration DDL through the native SQL transaction connection, so a preceding migration referencing users cannot block a later auth alteration through another pool.
- Trusted `assignRole` commands work without an application Reactivity Layer and preserve an existing service for commit invalidation.

### Breaking

- Admin registrations install their pages' permission middleware and require `AdminSessions` when their handler layer builds. Provide `Layer.succeed(AdminSessions, sessions)` once at the host instead of installing each page's `permissionLayer` by hand. Missing policy fails startup with the page id and permission name.
- Declare page middleware with identity’s `permissionMiddleware` so it provides `Identity` and `SessionUser` with the shared identity failures.
- Generated apps import `ReadStatistics` from `#ReadStatistics.ts` and `StatisticsPermission` from `#modules/notes/StatisticsPermission.ts`; migrate custom imports of `#appPermissions.ts` when applying the template update.
- `authColumnDrift` decodes PostgreSQL catalog rows and can fail with `SchemaError`. Callers that restrict its error channel to `SqlError` must also handle `SchemaError`.
- `suppressions/no-double-cast` reports hidden casts outside adapters and test kits: annotated JSON parsing, unchecked reflection bindings, SQL row generics, unchecked identity overloads, Context retagging and writes to readonly or native lifecycle fields. Decode unknown data with `Schema.decodeUnknownEffect` or `SqlSchema`, check implementation return types, and preserve native Context and lifecycle types. Existing repositories can record retained findings during first adoption with a reason.

## 0.12.0 - 2026-10-31

### Added

- `migrateBetterAuth` runs Better Auth schema migrations using the database from Effect's SQL service. Applications pass auth configuration without a database pool.
- Generated applications mount roles through identity, migrate the stored default through a numbered migration, and bootstrap the first owner through `assignRole`.
- Declare the user role field and its sign-up default through identity, and adopt existing users with `migrateBetterAuth(options, { defaultRole })` without an application backfill. Fresh and upgraded PostgreSQL schemas have the same non-null text column and database default.
- Let identity's database story kit migrate schemas with or without roles, inspect the stored role column and user roles, and model a missing role.

### Fixed

- Generated applications start with no quality baseline and rely on the jobs package’s peer installation of `pg-boss`.
- Loaded editors construct their form from the supplied row without an unreachable synchronous guard.
- Refuse missing stored roles with `Forbidden` and log the migration fix instead of failing requests with a defect.

### Breaking

- `registerAdmin` reports missing or extra page handlers as defects when its handler Layer is built. Consumers that catch synchronous registration errors must instead observe Layer acquisition failures.
- Pass `defaultRole` alongside `roles` to `betterAuthMount`. Remove application-owned role `additionalFields` and Better Auth's `admin()` plugin if it was only supplying roles. Add and run a numbered `migrateBetterAuth(options, { defaultRole })` migration before deploying, then bootstrap administrators through `assignRole`.

## 0.11.1 - 2026-10-31

### Changed

- Update `@shivaedev/access` from 0.3.2 to 0.3.3.
- Update `@shivaedev/contract` from 0.28.0 to 0.29.0.
- Update `@shivaedev/errors` from 0.2.0 to 0.3.0.

## 0.11.0 - 2026-10-31

### Added

- Read a user's stored sessions with `authTestDatabase.sessionsFor(userId)`, including native Effect expiry timestamps and clock-relative expiry state. Revoked and swept sessions disappear from the readout.
- Auth HTTP spans expose the selected rate-limit address and its peer or trusted-forwarded source as `auth.rate_limit.address` and `auth.rate_limit.address_source`, including counted and refused sign-in attempts.

### Changed

- Server and the platform dependency shell no longer declare `pg` as an optional peer; its PostgreSQL integration uses the native pool from sql.

### Fixed

- Validate GitHub ids in `AllowedAccounts` as decimal digits so a login such as `github:octocat` refuses boot with a `ConfigError` naming the entry and expected format. Providers without a known format continue to accept any non-empty id.
- Better Auth sign-in callbacks run Effects in an adapter with the mount's captured context and the request's AbortSignal. Cancelling an auth request interrupts its waiting sign-in policy.
- Preserve emailed verification and password-reset redirects behind bearer sessions. Browser responses keep redirect, empty and unparseable bodies intact while parseable JSON still has session tokens removed.
- Use Effect's clock for session administration expiry filters and expired-session sweeps. Better Auth session providers also reject sessions whose returned `session.expiresAt` has passed, so stories can advance `TestClock` without rewriting stored timestamps.
- A trusted peer without the configured forwarded header falls back to its connection address in development and tests as well as production.

### Breaking

- Replace `authDatabase(url, { max, application_name })` from identity's `server/better-auth/mount.ts` with `yield* betterAuthDatabase()` from `server/better-auth/adapters/database.ts`, inside the application's SQL environment. Pass the result as Better Auth's `database`. Use sql's `postgresLayer` for standalone processes; database-backed `appHost` exposes the client inside its `application` Effect. Move connection settings to `maxConnections` and `applicationName` on that SQL Layer. Auth now shares its connection budget and lifecycle; remove direct `pg` dependencies when no longer used.
- Replace `authTestDatabase(pool)` with `yield* authTestDatabase` in identity test fixtures, provided with the application's `SqlClient`.
- When applying the generated starter update, replace `poolSizes.auth` with the shared `poolSizes.sql` budget. Auth migrations use the application SQL environment; remove custom `AuthMigrationDatabase` providers.
- Better Auth mounts require the account's current password for `/change-email`, including signed bearer sessions. Send `password` alongside `newEmail` in the HTTP JSON body; Better Auth's typed `changeEmail` method does not declare this extra field. Passwordless accounts cannot change email under this default. Applications with another account-verification policy can explicitly opt out with `betterAuthMount(options, { hardening: { requirePasswordForEmailChange: false } })`.
- Better Auth mounts revoke existing sessions after a password reset by default. Applications that intentionally retain sessions must set `emailAndPassword.revokeSessionsOnPasswordReset: false` in their Better Auth options.
- Move direct imports of `signInPolicyOptions` from `server/better-auth/signInPolicy.ts` to `server/better-auth/adapters/signInPolicyOptions.ts`. Yield the returned Effect when building the mount and remove the runner argument; the adapter captures its own context. The `PolicyRun` type is removed. Applications using `betterAuthMount` need no changes.

## 0.10.1 - 2026-10-31

### Fixed

- End open authenticated streams with `AuthUnavailable` when a session revalidation cannot reach the auth provider. Revoked sessions still end with `Unauthorized`, and live-change subscriptions use identity's shared stream revalidation.

## 0.10.0 - 2026-10-31

### Added

- List active sessions with user details and activity times, and revoke one session through the permission-guarded `identity.sessions` contract. Session revocation uses the existing request and live subscription revalidation path.
- Generated applications grant session management to their admin and owner roles.

### Fixed

- Include `CHANGELOG.md` in published package contents so release notes are available in `node_modules`.
- Release checks reject published package `files` lists that omit `CHANGELOG.md`, naming the package and how to include it.
- End hosted live subscriptions with `Unauthorized` when the original session is signed out, revoked or expired, whether detected during a change hint or periodic revalidation. Keep `QueryReadDenied` for a signed-in viewer whose query policy refuses the read.
- Batch shared socket session lookups with an Effect scheduler yield so advancing `TestClock` past `streamRevalidationInterval` completes revalidation without another clock advance.
- Preserve typed session-provider failures during hint-time authorization instead of reporting them as read-policy refusals.

## 0.9.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.9.0 - 2026-10-30

### Added

- Access exports `AssignRoles` and `LastRoleAssigner` from `@shivaedev/access/roles.ts` for shared role policy declarations.
- Identity provides `assignRole(access, userId, role)` for trusted seeds and operator commands. Supply `SqlClient` and `Reactivity`; it returns whether storage changed and uses the Users page's PostgreSQL lock, last-role-assigner guard and commit invalidation.

### Breaking

- Identity mounts with `roles` close Better Auth's `/admin/set-role`, `/admin/update-user` and `/admin/create-user` HTTP endpoints and set its admin plugin's `adminRoles` to `[]`. Remove that setup from applications. Use the admin Users page for authorized requests and identity's `assignRole` for trusted server commands.
- Admin consumers import `AssignRoles` and `LastRoleAssigner` from `@shivaedev/access/roles.ts` instead of `@shivaedev/admin/permissions.ts` and `@shivaedev/admin/users/roles.ts`. The Users page uses identity's shared assignment operation; its permission checks, typed refusal and audit log remain.

## 0.8.0 - 2026-10-30

### Added

- Pass a provider-account lookup to a Better Auth mount's `admittedSessions(getSession, getProviderAccounts)` to read linked provider IDs through `SessionUserWithProviderAccounts` while enforcing admission and session revocation. Omitting the lookup preserves the base session shape.

## 0.7.0 - 2026-10-30

### Fixed

- Live reads and change subscriptions preserve policy failures instead of reporting read denial. Generated starter apps report notes database connection failures as `ServiceUnavailable` during the owner's live read.

### Breaking

- Query read policies declare their error and service channels with `QueryReadPolicy<Payload, E, R>`. Declare policy errors in the query's `rejections` and provide policy services when building its handler Layer. Custom subscription adapters call `querySubscription(rpc, references, viewer)` instead of resolving requests themselves. Use the native RPC type when calling `authorizeReads` or `resolveChanges` so their inferred channels include policy requirements and errors. The generated change stream includes the queries' declared rejections and service requirements; consumers handling that stream must handle those errors too.
- Admin pages install their permission's read policy for every query, preserving additional query restrictions. Remove repeated page-grant policies from individual queries and supply the page's permission middleware with the handler Layers.

## 0.6.0 - 2026-10-30

### Added

- Identity exposes a socket-scoped session coordinator for hosts to share session rechecks within a batch and drive stream revalidation from one timer.

### Fixed

- Hosted live subscriptions on one socket share hint-time session lookups and periodic session revalidation while retaining per-query read-policy checks and typed revocation failures.

## 0.5.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.5.0 - 2026-10-30

### Added

- Export `SessionUserSchema` from `identity.ts`, `IdentityFailures` from `middleware.ts`, and `providerFailure` from `server/providerFailure.ts` as the shared user description, middleware failure union and redacted provider-failure mapper.
- Access exports the `Permission` Schema and derives its type from it. Role resolution and identity session decoding use that Schema.
- Access exports `forbidden(permission)` and `unauthorized()` from `refusal.ts` for consistent permission refusals.
- Identity's `trustedOrigins` accepts an optional `sameOrigin: { trustedProxy }` policy using the transport guard's loopback and trusted-proxy authority checks. Session resolution supplies the transport peer address; RPC message headers cannot establish proxy trust.

### Fixed

- Report failures and defects masked by `rpcBoundary` through Effect's error reporters at Error severity with diagnostic redaction before returning the rejection.
- Log boundary-masked RPC failures once at ERROR with their redacted stack; keep declared rejections at INFO.
- Retry command-declared invalidation publication after the handler returns, with two bounded exponential backoffs. Exhausted retries preserve the committed result and resynchronize local live streams, then broadcast Resync to other PostgreSQL hosts when the change channel is reachable.
- Clarify that atomic record and bucket invalidation comes from the stored model and repository; command `invalidates` keys remain after-commit. No consumer API changes or migration are required.
- Run mounted session admission and session permission enrichment in the request fiber so request spans, log annotations and interruption survive policy checks.
- Generated apps accept their own forwarded HTTPS RPC requests without `PUBLIC_URL`, while refusing foreign origins. A configured `PUBLIC_URL` remains the explicit RPC origin allowlist.

### Breaking

- `mounted.admittedSessions(lookup)` now returns an Effect `SessionProvider`. Assign it directly to `sessions.provider` instead of wrapping it with `betterAuthSessions`, or use `mounted.sessions` for the default lookup and mounted roles. Provide the application's Config provider to the server Layer for request-time account checks and to explicit revocation workflows; revocation also uses the caller's environment.
- Import `trustedProxyRanges` from `server/trustedProxyRanges.ts` instead of `server/local.ts`, and `proxyRanges` from `server/proxyRanges.ts` instead of `server/trustedProxy.ts`. The forwarding exports have been removed.
- `sessionPermissions` now returns an Effect instead of a Promise. Yield it in the caller's Effect workflow.
- `server/sessionProfile.ts` has been removed. Decode or project profiles with `Schema.decodeSync(SessionUserSchema)` from `identity.ts`.
- Access, identity and React now share access's grant evaluator: an `any` grant covers an `own` check for the same permission name. An `own` grant still cannot cover an `any` check. Applications that need separate capabilities must declare separate permission names; record ownership checks still belong in `canAccess` or `requireAccess`.
- Replace `Access.requirePermission(user, permission)` with `requirePermission(yield* Access.resolve(user.role), permission)` from `@shivaedev/access/requirePermission.ts`. The new function takes a signed-in user; reject an absent session with `unauthorized()` from `@shivaedev/access/refusal.ts` before resolving its role. `requireAccess` continues to handle signed-out users itself.
- Replace identity's `requirePermission(permission)` with access's `requirePermission(yield* SessionUser, permission)`. There is no identity re-export. Admin's built-in handlers use this shared enforcement.
- Access's `requireAccess` now uses the shared permission refusal message, `Permission required: <name> (<strength>)`, instead of `Access denied: <name>`. Consumers should branch on the `Forbidden` tag.
- Identity treats an undeclared stored user role as a defect naming the role, rather than `AuthUnavailable`. RPC request tracing logs the defect and Better Auth's session endpoint returns HTTP 500. Consumers must correct the user's stored role or restore its application declaration; reserve `AuthUnavailable` handling for provider outages.
- Admin role assignment trusts its typed role input and leaves session role resolution to identity. RPC consumers need no change: the contract decodes the role. Direct callers of `changeUserRole` must decode untrusted role input with the application's `Role` schema before calling it.

## 0.4.0 - 2026-10-30

### Added

- Scope screen-driver verbs and readouts with `within(container)`, and mount named member screens with independent cookie sessions, atom registries and scoped roots through `memberScreens`.
- Create password-credential test users with Identity's `passwordUser` helper for real email sign-in stories.
- Quality accepts app migrations referencing the auth user id with `ON DELETE CASCADE` or `ON DELETE SET NULL`, while keeping auth reads and writes behind identity.
- Identity exports `userReference` from `server/better-auth/userReference.ts` so app migrations share the user table and id column names.
- Starter notes use a `user_id` foreign key with cascading deletion. A numbered migration renames the existing ownership column and adds the constraint for existing apps.

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.3.2 - 2026-10-29

### Changed

- Release with updated workspace dependencies.

## 0.3.1 - 2026-10-29

### Changed

- Release with updated workspace dependencies.

## 0.3.0 - 2026-10-28

### Added

- Identity exports `sweepExpiredSessions`, an Effect over the application's SQL client that deletes expired Better Auth sessions and returns the number removed without mounting auth.
- The starter worker sweeps expired auth sessions daily at midnight UTC. New apps and apps using the starter updater receive the schedule.
- `authTestDatabase(pool).expireSessions(userId)` expires only the selected user's sessions; omit the user id to expire every session.

### Fixed

- Enforce declared query read policies at the hosted RPC handler boundary, including contracts without identity middleware, whose viewer is anonymous. Query RPC error schemas include `QueryReadDenied` so native clients receive typed refusals before handlers run.
- Keep collection methods and untyped schema internals from making data parameters appear to carry callable services. Direct service implementations, nested dependency fields and service arrays remain subject to `effect/service-parameters`.

### Breaking

- Call `authTestDatabase(pool).expireSessions()` instead of yielding the `expireSessions` property directly.
- Move key imports from `@shivaedev/contract/keys.ts` to `@shivaedev/changes/keys.ts`. Declare bucket fields with `collection(name, idSchema, fields)` and publish affected buckets alongside record keys.
- Replace collection policy maps, `mergeReadPolicies`, `ReadPolicy` and `ReadPolicyMemoWindow` with each query's `readPolicy(payload, viewer)`. Declare the same query's live scope with `reads(payload, viewer)`. Bound query atoms and subscriptions refuse missing policies with a declaration error; one-off query `run` calls remain available. Denied queries refuse the entire subscription. Server adapters replace `QueryReads` and `ChangesReads` with `QueryDefinition` and `ChangesQueries`. Custom middleware calls `authorizeReads(effect, request, viewer)` and declares `MissingReadPolicy` and `QueryReadDenied` errors.
- Custom subscription adapters yield `ChangesQueries.resolve(references)`, call `querySubscription(requests, viewer)` and pass the authorized result to `makeLiveServer.subscribe(subscription, context)`. Metadata values expose `QueryDefinition.definition` and `CommandInvalidation.invalidates` instead of bare definitions and callbacks. Yield the Effect returned by `queryKeys(queries, references)` when projecting keys for a custom stream. `resolveChanges` supplies the authorized subscription in hosted applications. Changed hints can carry query positions so bindings can rerun session-scoped reads without deriving session scopes in the browser.
- Remove `appHost`'s `readPolicy` option and module policy registration. Session and permission middleware apply query policies using the current session viewer. Handle the new typed policy errors in native clients, including `QueryReadDenied` on query RPCs without identity middleware; widen explicit query error annotations accordingly.
- Replace `sessionCommandChanges` with `commandChanges` for custom session middleware. Command invalidation callbacks can receive the session viewer as their third argument. Announce viewer buckets there; background writers must explicitly publish those bucket keys after commit.
- Built-in admin queries declare their permission policies alongside their schemas and read scopes. Consumers keep supplying the existing session and permission middleware layers.
- Local Work Board and Fleet queries declare their existing loopback read access explicitly so their generated live subscriptions remain available.

## 0.2.0 - 2026-10-27

### Added

- Session hosts bound to a non-loopback address without proxy trust warn at startup to configure `TRUSTED_PROXY` or `config.trustedProxy` before forwarding RPC requests.

### Fixed

- Development auth accepts both `localhost` and `127.0.0.1` over HTTP on any port when `PUBLIC_URL` is unset. Explicit `baseURL` and `trustedOrigins` options replace those defaults.
- Auth rate limiting uses the connection peer address without a trusted proxy, separating client buckets and avoiding Better Auth's missing-client-IP warning. Trusted forwarding still takes precedence, and untrusted forwarding headers are ignored.

## 0.1.0 - 2026-10-27

### Added

- First release of `@shivaedev/identity`: request identity and the RPC middleware declarations (`identity.ts`, `middleware.ts`, `permission.ts`), session resolution, Origin policy, trusted proxies, permission enforcement and request tracing (`server/`), and the Better Auth mount, sign-in policy and test helpers (`server/better-auth/`). The service and middleware ids now name the package (`@shivaedev/identity/Identity`, `@shivaedev/identity/Authenticated` and so on).
