# @shivaedev/test-kits

Reusable building blocks let application stories send real email requests, start signed in and observe committed changes without carrying test infrastructure in production dependencies.

## Compose a story's preconditions

Keep the application's engine running and give its local story kit the preconditions and readouts it needs.

```ts
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { AppAuth } from "#server/AppAuth.ts";

const alice = yield* mintUser(AppAuth, { origin: host.baseUrl }, "alice", {
	providerAccounts: [{ providerId: "github", accountId: "1001", accessToken: "alice-token", scopes: ["repo"] }],
	role: "owner",
});
const response = yield* client.get("/notes", { headers: alice.headers });
```

The signed-in precondition mints a session; it does not exercise the application's sign-in flow. Keep sign-in stories at that flow's real boundary.

## Use the building blocks

Compose these helpers in the application's `test-support` facade. Keep actions and observations there and assertions in the spec. Effect owns each helper's scope, clock and failures.

### Email delivery

Import `inbox` and the `ReceivedEmail` type from `@shivaedev/test-kits/email/adapters/inbox.ts`. Acquire `inbox()` in a scope and provide its `mailerLayer` to the real email worker. It routes the Resend SDK to a loopback HTTP provider. `nextEmail` waits for the next accepted message, `emails()` reads accepted messages and `endpoint` exposes provider controls. `emailLink(email)` from `@shivaedev/test-kits/email/link.ts` is an Effect that extracts the first HTTP link from its text and fails with `MissingEmailLink`, from the same module, when the text has none.

### Signed-in identities

Import `mintUser`, `storyAuth`, `AUTH_TEST_SECRET`, `signedInUser`, `signInAgain` and `passwordUser` from `@shivaedev/test-kits/identity/adapters/betterAuth.ts`, and `storedProviderAccounts` and the `ProviderAccount` type from `@shivaedev/test-kits/identity/adapters/providerAccounts.ts`. `mintUser(declaration, host, name, { role, providerAccounts })` takes the application's auth declaration from identity's `defineAuth` and the story host's `{ origin, secureCookies? }`, and returns `name@app.test` signed in with that role or the declaration's default role, linked to each provider account it is given. It mounts the declaration for the test with Better Auth's `testUtils()` plugin, the host's origin and cookie choice, and `AUTH_TEST_SECRET` as its `BETTER_AUTH_SECRET`, so the story's host runs with `BETTER_AUTH_SECRET` set to `AUTH_TEST_SECRET`. `storyAuth(declaration, host)` returns that test-only Better Auth instance for the helpers below. The others use Better Auth's adapter without requiring its test plugin. `signedInUser(auth, fields)` returns the user, session, headers, cookies and token. Optional `providerAccounts` link provider accounts as `{ providerId, accountId, accessToken?, refreshToken?, idToken?, accessTokenExpiresAt?, refreshTokenExpiresAt?, scopes? }`. Tokens are stored the way Better Auth's OAuth callback stores them, encrypted when the declaration sets `account.encryptOAuthTokens`, so `AuthenticatedUserWithProviderAccounts` admits the minted user and Better Auth's `getAccessToken` returns the token and scopes without a real sign-in. `signInAgain(auth, userId)` renews the same user's session on the caller's Effect Clock. `passwordUser` accepts either `password` or `passwordHash`; use an existing hash when password hashing is only a precondition. `storedProviderAccounts(auth, userId)` returns a Promise, not an Effect, so call it inside `Effect.promise`; it reports credential-presence booleans without returning credential values.

Put a minted session into an HTTP visitor's cookie jar with the visitor's `seedCookies`, passing the `cookies` that `mintUser`, `signedInUser` or `signInAgain` returns; the visitor then sends the session like one the app set at sign-in. Mint with the visitor's public URL as the host's `origin`, so the cookie's domain is the visitor's host:

```ts
const ada = yield* httpVisitor(upstream, { baseUrl: publicUrl });
const { cookies } = yield* mintUser(AppAuth, { origin: publicUrl }, "ada");
yield* ada.seedCookies(cookies);
```

`sessionCookie(cookies)` from `@shivaedev/test-kits/identity/sessionCookie.ts` returns the Better Auth session cookie out of a list of cookies, or `undefined` when the list holds none. It knows the cookie by its name, `better-auth.session_token`, including the `__Secure-` form a host with secure cookies sets, so a kit never spells that name. It takes any list of objects with a `name`: an HTTP visitor's `yield* ada.cookies()`, the `cookies` of `signedInUser`, or Effect's parsed `Cookies` from a `Set-Cookie` or `Cookie` header. A kit translates what it finds into domain words, such as whether the session cookie is HttpOnly.

### Encrypted columns

Import `COLUMN_ENCRYPTION_TEST_KEY` and `columnKeyTestLayer` from `@shivaedev/test-kits/sql/columnKeyTestLayer.ts`. Provide `columnKeyTestLayer` wherever a story writes or reads `@shivaedev/sql`'s `encrypted(...)` columns: it supplies `ColumnKey`, `Aead` and `SecureRandom`, reading the key through `ColumnKey.fromConfig` as a deployed process does. Start the story host with `COLUMN_ENCRYPTION_KEY` set to `COLUMN_ENCRYPTION_TEST_KEY`, so values the story seals open in the host and the other way round. A host started with any other key refuses them.

### Social sign-in

Import `fakeOauthProvider` from `@shivaedev/test-kits/identity/oauth.ts` and acquire it in the story's scope. It runs a loopback OAuth 2.0 / OpenID Connect provider; the application's real Better Auth mount handles the redirects, code exchange and session creation.

```ts
const provider = yield* fakeOauthProvider({
	profile: { sub: "123", email: "alice@example.test", name: "Alice" },
});
```

Use `provider.credentials.clientId` and `clientSecret` in Better Auth. For OIDC, configure its `genericOAuth` plugin with `discoveryUrl: provider.discoveryUrl`, scopes `openid`, `profile`, `email` and `requireIdTokenVerification: true`. Drive `signIn.social` with that provider's ID. The provider publishes RS256 signing keys through JWKS and returns signed ID tokens. For GitHub, use `routeOutbound` from `@shivaedev/test-story/server/routeOutbound.ts` to route `github.com` and `api.github.com` to `provider.server.url` while retaining the real GitHub client.

Consent is accepted by default; yield `provider.refuseConsent()` before visiting the authorization URL to return `access_denied` with the original state. Codes are single-use, bound to the client and redirect URI, and expire after one minute on the acquiring Effect Clock. Advance the story clock between the provider redirect and the app callback to exercise expiry. S256 PKCE is checked when the client supplies a challenge. Token exchanges accept client credentials in POST fields or HTTP Basic authentication; issued bearer tokens grant profile access for one hour.

`profile` accepts a subject, email, name and optional `emailVerified` (default true), or a function of the authorization request for multi-user stories. `routes` adds provider-specific HTTP endpoints, such as organization membership. `provider.server` exposes test-story's request observations, holds and fault controls. Keep that composition in the application's story kit. This provider covers authorization-code sign-in; refresh grants, provider logout and a browser consent screen are outside its scope.

### Phones

Import `fakePhone` from `@shivaedev/test-kits/native/adapters/fakePhone.ts` in a kit that runs in test-story's DOM environment. It turns the story's document into the page of the app installed on a phone, and only the phone's plugins are fake: the application's own phone entry, its auth client, HTTP and the socket run for real.

```ts
const phone = yield* fakePhone({ app: nativeApp, host: host.url, system: "iOS" });
const scope = yield* Scope.make();
yield* act(startPhone(container).pipe(Effect.provide(phone.layer), Scope.provide(scope)));
```

`app` is the application's `defineNativeApp` declaration and `host` the address where the story's host listens. The page has the bundle's origin of the chosen `system`, Android by default, and reaches the host under the declared `origin`. The WebView keeps the browser's rules for such a page: it sends its origin, asks with a preflight first, refuses an answer the host does not share with it and hides the headers the host does not expose. `link` is the link that starts the app, and `login` a credential an earlier run saved. A minted session's cookie holds that credential URL-encoded, so decode it; `sessionCookie` from `@shivaedev/test-kits/identity/sessionCookie.ts` finds the cookie:

```ts
const { cookies } = yield* signedInUser(auth, { email: "alice@app.test", name: "Alice" });
const login = decodeURIComponent(sessionCookie(cookies)?.value ?? "");
```

Start the app through an entry that leaves its scope to the caller, as above and as [the native package shows it](https://github.com/ShivaeDev/platform/tree/main/packages/native#start-the-app-on-the-phone), so the story can end the app. The verbs act as the person or the phone does:

| Verb                                  | What happens                                                                                                                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resumes()`                           | The person comes back to the app                                                                                                                                                          |
| `goesToBackground()`                  | The person goes to another app: the page gets `visibilitychange`, which the WebView sends before the phone suspends it                                                                    |
| `pressesBack()`                       | Android's back gesture, with the page's real history. As Android's WebView does, it counts no page that a link left; an iPhone has none, so there it dies                                 |
| `opensKeyboard()`, `closesKeyboard()` | The keyboard opens or closes. Android makes the page shorter by it, and an iPhone lays it over the page                                                                                   |
| `turns()`                             | The person turns the phone on its side, or back                                                                                                                                           |
| `opensLink(url)`                      | A link reaches the running app                                                                                                                                                            |
| `closesAndReopens(link?)`             | The phone ended the app and the person, or `link`, opens it again; secure storage and `localStorage` stay. Unmount the app and close its scope before, then start it again                |
| `reloadsPage()`                       | The page loads again in the same WebView; unmount and start again as above                                                                                                                |
| `reinstalls()`                        | The person deletes the app and installs it again; an iPhone keeps the login, Android and web storage do not. Unmount and start again as above                                             |
| `locksStorage(locked)`                | The phone is locked: Android refuses to read the login, an iPhone reads it as missing                                                                                                     |
| `slowsStorage(duration)`              | Every answer of the secure storage takes that long on the story's clock; with `undefined` it is fast again                                                                                |
| `spoilsLogin()`                       | Android can no longer decrypt the stored login, so it refuses every read until the login is removed or replaced                                                                           |
| `silences(plugin)`                    | The `app`, `bars` or `storage` plugin, or with `page` an iPhone's question for its safe area, answers nothing: `asked` completes at the first call, and `ends` lets it answer all of them |
| `holdsNextAnswer(path)`               | The host's next answer on `path` waits: `arrived` completes when it is on its way, and `release` lets it through                                                                          |

`bars()` reads the theme the system bars were last given, `barsBackground()` the color that Android was last given for the area around the page, as `#rrggbb` (an iPhone follows the page without being told, so there it is `undefined`), `inFront()` whether the app is still in front, `savedLogin()` the login in secure storage, `loginLeavesPhone()` whether it was stored so that it syncs or moves to another phone, `listening()` the events the app listens to, `safeAreaBottom()` what `env(safe-area-inset-bottom)` is on an iPhone without a home button, with the bar that iOS 26 adds to it (0 on Android), and `pending` is a stream for `screenDriver`'s `transport` that is `true` while a request to the host is open. A fake plugin proves how the application uses the plugin, and nothing about the plugin or the phone.

An app with [optional parts](https://github.com/ShivaeDev/platform/tree/main/packages/native#choose-optional-parts) gives its phone their fakes. Each stands in a module of its own, so an app without the part needs no plugin for its stories:

```ts
import { fakeStore } from "@shivaedev/test-kits/native/adapters/fakeStore.ts";
import { fakeHaptics } from "@shivaedev/test-kits/native/fakeHaptics.ts";

const haptics = fakeHaptics();
const store = fakeStore({ app: nativeApp, newerVersion: true });
const phone = yield* fakePhone({ app: nativeApp, host: host.url, parts: [haptics, store] });
```

`haptics.taps()` lists the strength of each tap, such as `"LIGHT"`, and `haptics.breaks()` makes the plugin refuse every call. The store is Google Play or the App Store, after the phone's `system`. `broken: "refuses"` is a plugin that refuses every call, and `broken: "silent"` one that never answers. `installedFrom: "elsewhere"` is a build that did not come from it, which Play refuses to answer and the App Store does not notice, and `inApp: false` an update that Play does not download inside the app.

| Verb or readout                                             | What happens                                                                                         |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `publishes()`                                               | The store gets a newer version; the app learns of it when the person returns                         |
| `personAccepts()`, `personDeclines()`                       | The person answers the dialog that Play shows before a download, and without an open dialog they die |
| `downloads(share)`, `finishesDownload()`, `failsDownload()` | The download reaches a share from 0 to 1, or ends                                                    |
| `fillsStorage()`                                            | Play can no longer install what it downloaded                                                        |
| `goesOffline(offline)`                                      | The store does not answer, or answers again                                                          |
| `holdsNextAnswer()`, then `answersLate()`                   | The next question gets no answer, until what the store knew when it was asked arrives                |
| `page()`                                                    | The address of the store page the app opened                                                         |
| `runningVersion()`                                          | `"old"` until the app restarts into the update, then `"new"`                                         |

`fakePush` from `@shivaedev/test-kits/native/adapters/fakePush.ts` is what the page sees of the phone's notifications with the [`push` part](https://github.com/ShivaeDev/platform/tree/main/packages/native#send-notifications):

```ts
const push = fakePush();
const phone = yield* fakePhone({ app: nativeApp, host: host.url, parts: [push] });
```

`permission: "granted"` or `"denied"` is what the person answered at an earlier start, and `asksPerson: false` an Android 12 or older, which lets every app send without a question.

| Verb or readout                        | What happens                                                                                                |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `personAnswers("allows" \| "refuses")` | The person answers the phone's question, and without an open question it dies                               |
| `personSets("granted" \| "denied")`    | The person changes the permission in the phone's settings; the app learns of it when they return            |
| `changesToken(token)`                  | The phone gets another address                                                                              |
| `givesNoToken(reason)`                 | Later registrations fail with that reason                                                                   |
| `questions()`, `addresses()`           | How the person answered each question of the phone, `"waits"` for an open one, and each address the app got |

A tap on a notification reaches the page as a link: `phone.opensLink(pushLink(nativeApp, "/notes/fern"))` with `pushLink` from `@shivaedev/native/pushLink.ts`, or the same link given to `closesAndReopens` when the app was closed.

`fakeUpdates` from `@shivaedev/test-kits/native/adapters/fakeUpdates.ts` is the updater's plugin of the [`updates` part](https://github.com/ShivaeDev/platform/tree/main/packages/native#update-the-page-without-a-store-release) together with the host's pages. It signs with a key of its own, so start its `app`, which is the given declaration with that key:

```ts
const updates = yield* fakeUpdates({ app: nativeApp, build: 3 });
const phone = yield* fakePhone({ app: updates.app, host: host.url, parts: [updates] });
yield* act(startPhone(container).pipe(Effect.provide(phone.layer), Scope.provide(scope)));
```

`build` is the number of the installed store build, 1 by default, and `broken` is the same as for the store. Each start of the app writes the version of the page that runs into the document's head, as a page that `updates build` made carries it. The plugin installs only what a release sealed, as the real one does in native code. The document cannot load another page, so when `restarts()` counts one more after a start or an action, unmount the app, call `updates.loadsStartedPage()` and `phone.reloadsPage()`, and start it again: the app then runs the page the phone switched to. `loadsStartedPage()` opens the start address as the plugin does: the WebView adds it to the history unless the current entry already has that address, and Android's plugin first clears the entries before the current one. Give `pending` to `screenDriver` beside the phone's `pending`, because an app answers the host only after several calls to the phone.

| Verb or readout                                       | What happens                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `publishes(name, options?)`                           | The host serves a new page called `name`. `minimumBuild` makes it one for newer store builds, and `forged` one that no phone may take: `"altered"`, `"dated two days ahead"`, `"for another app"`, `"for another channel"`, `"for another host"` or `"signed with another key"`. It returns `withdrawn`, which serves the page before again |
| `pageScriptInstalls(name, { label, sealed, starts })` | A script in the page hands the plugin a page that the host published, under the version `label` or `{ of }` another published page, with the seal of its release or with one of its own, and starts it unless `starts` is false. It gives `"installed"`, after which the app restarts, `"downloaded"` or `"refused"`                        |
| `damagesDownloads(damages)`, `goesOffline(off)`       | Later downloads arrive damaged, or the phone reaches the host no more; `false` ends either                                                                                                                                                                                                                                                  |
| `refusesRestarts(refuses)`                            | The phone refuses to start a page that it holds, until `false`                                                                                                                                                                                                                                                                              |
| `installsStoreBuild(build, name)`                     | The person installs another store build with its own page, which drops every downloaded page when the number differs                                                                                                                                                                                                                        |
| `phoneWaitsForPage()`                                 | The phone's wait for the new page's start ends. A page that did not confirm its start is rolled back, and it says `true`; then start the app again as after a restart                                                                                                                                                                       |
| `running()`, `holds()`                                | The name of the page that runs, and each page the phone holds with its status                                                                                                                                                                                                                                                               |
| `restarts()`, `storeOpened()`                         | How often the app restarted into another page, and whether it opened its store page                                                                                                                                                                                                                                                         |

A page counts as started in the fake as soon as the app confirms it, so give a story that needs a page which never starts a render of its own that draws nothing.

`fakeTabBar` from `@shivaedev/test-kits/native/adapters/fakeTabBar.ts` is the phone's tab bar for the `tabBar` part:

```ts
const tabs = fakeTabBar();
const phone = yield* fakePhone({ app: nativeApp, host: host.url, parts: [tabs] });
yield* act(tabs.taps("Tags"));
```

`iosVersion` is 26 by default, where the system draws the bar in the phone's theme until the page gives the bar its own, adds it to the page's safe area and reports no height for it; with 18 the bar lies over the page, as on Android. After a turn the plugin reports the bar's height once the page has answered to it; `reportsTurn: "before"` and `"with"` let the report come earlier. `broken` is the same as for the store. `left` is the title of a tab in the bar of a page that loaded again since, because the phone keeps a bar longer than its page.

| Verb or readout                         | What happens                                                                                                                                                                                                                                                                              |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `taps(title)`                           | The person taps a tab; without that tab on the screen they die. Android reports a tap on the selected tab only through the generated project, which the part asks to watch the bar                                                                                                        |
| `breaks(how)`                           | From now on the plugin refuses every call (`"refuses"`) or answers none (`"silent"`); with `undefined` it works again                                                                                                                                                                     |
| `holdsNextCall()`, then `answersLate()` | The phone takes the next call, and those after it, only when told                                                                                                                                                                                                                         |
| `bar()`                                 | What the person sees: the colors the system takes, on iOS 26 with the `glass` in `"dark"`, `"light"` or `"the phone's theme"`, those of the `badges`, the title of the `selected` tab, and each tab with its `title`, its `badge` and the shapes of its `icon`; `undefined` without a bar |
| `seen()`                                | After each call the phone took: the selected title, `"no bar"`, or `"the bar fades out"` when the call took a bar away with an animation                                                                                                                                                  |

### Discord bots

Import `fakeDiscord` from `@shivaedev/test-kits/discord/fake.ts` and acquire it in a scope. Its loopback `server` supports the standard fake HTTP fault controls. The bot is `fake.bot`, user `100` named `story-bot`: `GET /users/@me` returns it, and the gateway's READY carries it as `user`. Seed the rest of Discord with `addUser`, `addGuild`, `addChannel`, `addRole`, `addMember` and `addThread`, typically in a kit trait. The fake then serves `GET /channels/:id`, the guild (with `approximate_member_count` and `approximate_presence_count` under `with_counts=true`), its channels, roles and active threads, a member and the member list (`limit`, default 1, and `after` by user id), public archived threads newest first (`before`, `limit` and `has_more`), `GET /users/:id`, the bot's guilds (paged by `after`), `POST /users/@me/channels`, which returns the same DM channel for the same recipient, and `PUT` and `DELETE` of a member's role. An id the fake does not know answers 404 with Discord's error code, such as `Unknown Member` (10007). Messages take `content`, `embeds`, `components`, `allowed_mentions` and `message_reference`, read back with `author`, `timestamp`, `edited_timestamp`, `attachments` and `flags`, and a reply carries its `referenced_message`. Discord's refusals for an empty message, conflicting allowed mentions, a reply to an unknown message and an edit of another author's message are modelled, and an unknown message answers `Unknown Message` (10008). Channel history reads newest first and pages with `limit`, `before` and `after`. `addMessage` seeds another author's message with attachments and reactions, and takes its `id`, `sentAt`, `type` and `webhookId` when a story needs them. Ids are snowflakes, as on Discord: a seed that names only an id carries the time in that id, a seed that names only `sentAt` gets an id for that time, with both, the id decides the message's place in the history, and messages the bot sends later are newer than every seeded one. For a webhook's message, seed the webhook's name with `addUser` and use it as the author. An embed over one of Discord's limits (title 256 characters, description 4096, 25 fields, field name 256, field value 1024, footer 2048, author name 256, and 6000 over all embeds of the message, each measured without surrounding space) answers 400 `Invalid Form Body` (50035). `interact(seed)` dispatches `INTERACTION_CREATE` over the gateway; the bot answers with the interaction callback (types 1, 4, 5, 6, 7 and 9, refusing a second answer), edits `PATCH /webhooks/:app/:token/messages/@original` and follows up through `POST /webhooks/:app/:token` once it has answered. A deferred answer (type 5) with the ephemeral flag 64 stays private, and one without it stays public, whatever flags a later edit sends. A token the fake never issued answers 404 with `Unknown Webhook` (10015) or `Unknown interaction` (10062). Use the token `story-discord-token` with the real Discord REST client and set its API URL to `server.url`; `acceptToken(token)` lets Discord accept another bot token too, and any other token answers 401.

Read the fake's state back without going through the REST routes: `messagesIn(channelId)` answers a copy of the channel's messages, oldest first, in Discord's shape; `rolesOf(guildId, userId)` answers a member's role ids; and `thread(id)` answers the thread, including the `owner_id` that `addThread` takes as `ownerId` (the bot by default). Each fails the story when the fake does not know the channel, member or thread.

Script Discord's refusals with these controls. `denyChannel(id)` answers 403 `Missing Access` (50001) to reading the channel or thread, its history and its archived threads, and to posting, editing or deleting its messages; with an archived thread's id it models a thread whose messages the bot cannot read. `denyMemberList(guildId)` answers the guild's member list the same way. `denyGuild(guildId)` answers every route of the guild that way, and those of its channels and threads, including ones added after the denial; the bot's own guild list still names it. Each returns a `lift` that ends the denial. `refuseDirectMessages(userId)` makes a message to that user's DM channel answer 403 `Cannot send messages to this user` (50007) until its `lift`, and opening a DM with a recipient id that is not a snowflake answers 400 `Invalid Form Body` (50035) with Discord's `recipient_id` error. `archiveThread(id, archivedAt)` archives a thread, for example between the bot listing the active threads and reading one. As on Discord, where every fake thread is unlocked, an edit in an archived thread answers 400 `Thread is archived` (50083), a delete still works, and a new message unarchives the thread. `outage()` makes every REST route answer 503 until its `lift`. `denyChannel`, `denyMemberList` and `outage` are repeating faults of the fake HTTP server, answered before any fault scripted after them; a scripted fault is answered before `denyGuild` and `refuseDirectMessages`. Provide `gateway.transport` as the real gateway client's `GatewayTransport`; it speaks identify, heartbeat and resume frames, retains sessions and replays dispatches emitted during a dropped connection. Like Discord, it ends the session when the client closes with code 1000 or 1001, so a later resume is refused. `GET /gateway/bot` answers with one shard and 999 remaining session starts. `gateway.dispatch(type, data)`, `drop(code?)`, `invalidate(resumable)` and `unreachable(count)`, which refuses the next `count` connections with close code 1006, change the provider, while `frames`, `closeCodes` and `urls` expose outbound observations. Drive reconnect and rate-limit time through the story kit's controlled clock.

### GitHub Apps

Import `fakeGitHubApp` from `@shivaedev/test-kits/github/fake.ts` and acquire it in a scope. The provider exchanges signed App JWTs for installation tokens over loopback HTTP. Give the real `@shivaedev/github` client its `credentials.appId`, `Redacted.make(credentials.privateKey)` (the kit hands out the PEM as a plain string), an installation ID and `server.url` as `GitHubConfig.apiUrl`.

```ts
const github = yield* fakeGitHubApp({
 routes: ({ installationToken }) => ({
  repository: {
   guard: installationToken,
   path: "/repos/acme/widgets/issues/3",
   reply: () => ({ body: { title: "Ship widgets" } }),
  },
 }),
});
```

`routes` uses test-story's named fake HTTP routes for REST reads and writes and GraphQL POSTs. `installationToken` admits issued tokens, `installationOf(request)` returns their installation ID, `scopeOf(request)` returns the `permissions`, `repositories` and `repositoryIds` their exchange asked for (`undefined` without a live token), and `appRequest` checks an App JWT. Routes own their paths; `prefix` changes the token exchange path for Enterprise API bases. Supply `credentials` from `githubAppCredentials()` in `@shivaedev/test-kits/github/adapters/credentials.ts` when several fixtures need the same App key.

Every installation is installed by default. List `installations` to install only those IDs: a token exchange for any other installation fails with 404 and GitHub's `{ "message": "Not Found" }` body, which the real client reports as `GitHubAppError` with `status: 404` and `detail: "Not Found"`. Installations in `suspended` count as installed, and their exchanges fail with 403 and `This installation has been suspended`. `suspend(installationId)` and `unsuspend(installationId)` change that during a story; a client retries the exchange after its suspension is lifted. A successful exchange answers 201 Created, as GitHub does. Issued tokens carry an `expires_at` one hour after the acquiring Effect Clock's current time; set `tokenLifetime` to an Effect duration to change it, or yield `setTokenLifetime(duration)` during a story to change it for tokens minted afterwards. Advance the story clock to drive the client's refresh, which happens five minutes before expiry. A route guarded by `installationToken` answers 401, as GitHub does, for a token past its `expires_at` and for a token that `revoke(installationId)` revoked; `revoke` revokes every token issued to that installation so far, and the real client exchanges a new one on the 401.

`state.tokenRequests` reads every App-signed token exchange in order as `{ installationId, outcome, permissions?, repositories?, repositoryIds? }`. `outcome` is `"issued"`, `"not found"` or `"suspended"`, and the scope fields hold exactly what the request body asked for, so a story can assert the permissions and repositories its application requested.

`server.requests` records method, path, headers and raw body; `server.scriptFault`, `hold` and the other fake HTTP controls drive rate limits and delayed or refused exchanges. Return rate-limit headers on routes or script a 403/429 reply with `retry-after` to exercise the real client's typed rate-limit handling. The kit does not simulate a GitHub database or interpret GraphQL queries: route replies describe the outside provider's data.

Send GitHub deliveries with `deliverWebhook` from `@shivaedev/test-kits/webhooks/deliver.ts`, passing the fake's `webhookSource` as `source` and the `x-github-delivery` and `x-github-event` headers. It signs the body with the fake's webhook secret and returns the receiver's native response, body included; set `"x-hub-signature-256": null` to send an unsigned delivery. Configure the receiver with `credentials.webhookSecret`; `credentials.webhookSignature(body)` is available for signature-specific stories. Drive token expiry and rate-limit time through the story clock. No client implementation is replaced.

### MCP bearer tokens

Import `mcpBearerToken` from `@shivaedev/test-kits/mcp/adapters/bearerToken.ts`. With the application's mounted Better Auth instance (JWT and MCP provider plugins enabled), an existing signed-in user and OAuth client, mint the token precondition:

```ts
const access = yield* mcpBearerToken(auth, {
	userId: alice.user.id,
	clientId: client.clientId,
	resource: `${publicUrl}/mcp`,
});
```

The verb creates a persisted `mcp` consent grant and signs a bearer token with the app's advertised issuer and JWT key. It includes the subject, client, grant, resource audience, scope, issued-at and one-hour expiry on the Effect Clock. The result contains `token`, bearer `headers` and `grantId`. Use the token with the app's real MCP adapter; revoking the grant refuses it. This mints a precondition and does not exercise browser OAuth consent or code exchange.

### SQL change coverage

Import `withChangeCoverage`, `expectPublished`, `UnannouncedWrites`, `PublishedKeysMismatch` and the `ChangeCoverage` type from `@shivaedev/test-kits/sql/testing.ts`. `withChangeCoverage(body, { covers }?)` checks PostgreSQL write counters inside `transact` and rolls back writes without declared, recorded keys. `body.pipe(expectPublished(keys))` checks distinct published keys after the body; a mismatch cannot undo a completed commit. The [change guide](https://github.com/ShivaeDev/platform/blob/main/docs/framework/changes.md) explains declarations and publication boundaries. Compose these with [test-sql](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#readme) for PostgreSQL isolation.

### Contract subscriptions

Import `watchHints`, `layerMemoryProtocol` and the `HintViewer` type from `@shivaedev/test-kits/contract/testing.ts`. `watchHints(stream)` starts a scoped listener and waits for its first update, including a live query’s initial `Result`. Its readout retains `Result`, `Unchanged` and `QueryReadDenied` deliveries. Assert delivered values, or wait on a mounted query's completion signal. `layerMemoryProtocol(group)` connects the native RPC client and server in-process; provide the real group's handlers and middleware. Before it serves, it runs the application host's `schemaSensitiveKeys` check from `@shivaedev/errors/schemaSensitiveKeys.ts` over the group, so a spec that serves a group the host would refuse to start fails too, with the host's error and message: `SensitiveFieldConflict` when one RPC uses a field name both as sensitive and as public, and `InvalidRedactionMask` when a failure's mask does not decode through its schema. The Layer dies with that error, because a client factory takes a protocol Layer that cannot fail. When the host lists extra keys in `config.sensitiveKeys`, pass the same list as `layerMemoryProtocol(group, { sensitiveKeys })` so both judge the group alike.

`layerLiveMemoryProtocol(group, handlers)` from `@shivaedev/test-kits/contract/liveMemoryProtocol.ts` serves the same in-process connection as a live host: give it the group and the handlers of its queries and commands, and it serves them through the application host's own composition, `servedGroup` from `@shivaedev/server/servedGroup.ts` and `servedHandlers` from `@shivaedev/server/servedHandlers.ts`, so a client's queries subscribe and its commands are reflected as on the application host. Pass the contract or a merge of contracts, not `Contract.application`: TypeScript rejects a group whose queries lack their `$changes` stream, and an untyped one makes each mounted query fail with a defect naming the contracts whose stream is missing. The in-process connection stays open like a WebSocket. `liveHost(group, handlers, { protocol })` returns that served group and its handlers for a story that runs its own transport, such as a socket host; pass the `protocol` the transport serves, because the host refuses a `$changes` subscription over `"http"` with `WebSocketRequired`. Each host owns its change channel; pass `channel: liveChannel()` built once to share one between several transports. A repository that publishes its commits must run on the host's `Reactivity`, so build its store inside the handlers Layer rather than on the story's runtime.

`connectionActivity(app)` from `@shivaedev/test-kits/contract/adapters/connectionActivity.ts` lets a screen kit settle and sync on an application whose client connects inside its session boundary. Pass the `clientApp` before rendering: its `connect(session, registry)` returns a connection with the client's `runtime` and `sync`. It returns `{ app, activity, sync }`. Render `app`, and pass `activity(settled?)` as `screenDriver`'s `activity` beside the kit's `pending` and `transport` signals, so one `settle()` waits for all of them together, including each of the story's commands until the open live queries reflect it, and the live queries that a resume reopens, whether `fakePhone`'s `resumes()` or the browser's `visibilitychange`, `online` or `pageshow` event caused it. A live query that still reads when the screen closes keeps the host busy for a moment that no signal reports, so call `sync()` after another viewer's write, and stop the host before you close the database. Pass `sync` as the same driver's `sync`, so the driver's `sync()` after a write the screen's client did not make returns once the open live queries show it; it runs `screenSync(connection, registry)` from `@shivaedev/contract/screenSync.ts` for the connection and registry of the app's latest connect. Both follow the connection the app made last, so they keep working after sign-in, sign-out or a session change starts a new connection. `settled` defaults to `isClientSettled`; pass `isClientIdle` for a verb that refreshes a loaded query. Before the app connects, the signal reports no pending work and `sync` completes at once.

`memoryQueryStorage()` from `@shivaedev/test-kits/contract/memoryQueryStorage.ts` keeps stored query results in memory for a story. Pass its `layer` as `SessionBoundary`'s `persist`, and read what the device holds from its `users` map, keyed by user and then by query key. Reuse one instance across a reload to give the new registry the same storage.

### Jobs

`linkedWorkerSpans(sender, spans)` from `@shivaedev/test-kits/jobs/testing.ts` reads native recorded Effect spans and returns the pg-boss consumer spans whose links match both the sender's `traceId` and `spanId`. It returns every matching attempt, including retries, and no matches before a worker runs. An untraced job has no sender link. Settle the workers before reading their completed attempts; this readout does not wait or read queue storage.

`testing.ts` gives story kits a controller for one real pg-boss client. Create a fresh controller per runtime, provide its `clientFactory` as the runtime's `JobsClientFactory` from `@shivaedev/jobs/server/JobsClientFactory.ts` with `Layer.succeed(JobsClientFactory, testing.clientFactory)`, and keep the jobs Layer scoped as usual. A controller owns one client: build every `pgBossLayer` of that runtime from one Layer so they share it, or give each separately built runtime its own controller. `jobs(queue, options?)` returns jobs-owned `Job` metadata with `data` decoded through the queue's Schema, including traced payloads. For a scheduled run with no payload, pass `{ name: Cleanup.name, schema: Schema.Null }` to read `data: null`. Invalid durable data fails with `PgBossPayloadError`; decoding services remain in the Effect's requirements.

This producer story uses the `SendEmail` definition and `Jobs` service from above. `databaseUrl` points to the story's PostgreSQL database:

```ts
import { Context, Effect, Layer, Option } from "effect";
import { TestClock } from "effect/testing";
import { expect } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { makePgBossTesting, testRetryPolicy } from "@shivaedev/test-kits/jobs/testing.ts";

const emailStories = storyKit({
	clock: "test",
	*create() {
		const testing = makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed), retryPolicy: testRetryPolicy });
		const context = yield* Layer.build(
			Jobs.layer({ jobs: [SendEmail] }).pipe(
				Layer.provide(pgBossLayer({ connectionString: databaseUrl })),
				Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)),
			),
		);
		return { jobs: Context.get(context, Jobs), testing };
	},
	name: "queued email",
	stages: ["ready"],
	verbs: ({ jobs, testing }) => ({
		enqueue: (userId: number) => jobs.enqueue(SendEmail, { userId }),
		testing,
	}),
});

emailStories.it("decodes the queued email", [], function* ({ enqueue, testing }) {
	const id = Option.getOrThrow(yield* enqueue(42));
	expect(yield* testing.jobs(SendEmail)).toMatchObject([{ id, data: { userId: 42 }, state: "created" }]);
});
```

Set `retryPolicy: testRetryPolicy` through the controller to override queue and send settings with `retryDelay: 0` and `retryBackoff: false`. A failing worker can then exhaust its native retries without production backoff. The policy applies to subsequently sent jobs; it does not rewrite jobs already stored.

To pass time, use the controller's `timePasses` verb with the same native story `TestClock`:

```ts
import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";

const testing = makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) });
yield* testing.timePasses("1 day");
```

The controller advances the application clock and pg-boss's PostgreSQL clock together, wakes due workers and waits for their settlement. A `RetryAt` later than the new time remains deferred. Provide `testing.clientFactory` as the `JobsClientFactory` as above, and use an isolated database for each story. Passing time first waits for existing work to settle; release a held handler before advancing this controller. Supply the story clock so both the application and pg-boss stay under the kit's control.

Set `clock` only when the controller's client is the only pg-boss client that writes to the story's schema. With `clock`, the controller's sessions read pg-boss's `job_now()` from the story's TestClock, while any other client, such as an application host built in its own runtime with its own controller or the default factory, enqueues at real time. Its jobs are then later than the controller's clock: `runUntilIdle()` returns without waiting for them and the controller's worker does not run them. When a host and a worker run in one runtime on one `pgBossLayer`, the one testing client serves both and `clock` works. When they are built separately, as the starter's `applicationHost` and `applicationWorker` are, leave `clock` out: the controller then reads real time, and `runUntilIdle()` waits until its worker has run the jobs another client enqueued.

`schedules()` lists registered schedules as `{ name, cron, timezone }` entries from PostgreSQL. `trigger(schedule)` takes a schedule definition, such as `Cleanup`, and enqueues one run now using its stored schedule data and options. It returns the run ID, or null when pg-boss suppresses the send. Register `Cleanup.run(effect)` in the testing Layer first, then yield `testing.trigger(Cleanup)` and `testing.runUntilIdle()` before observing the Effect's result. An unregistered schedule fails with `PgBossTestingError` (`operation: "trigger"`).

`refreshQueueStats(queue?)` requests a native pg-boss supervisor pass for one queue, or all queues when omitted, so a later `health` read from the jobs service sees refreshed counts. Like the service method, it performs native queue maintenance and respects pg-boss monitor intervals and backoff.

`failNextSend(queue)` arms one send failure for that queue. The next valid `enqueue` fails with the usual typed `PgBossError` (`operation: "enqueue"`); the following send proceeds normally.

`expireAfter(queue, n)` takes a positive attempt count: configure it before enqueueing to limit subsequent jobs to `n` attempts. Each successful send keeps its own expiry rule; later changes and duplicate-ID sends do not alter pending jobs. Earlier attempts run the handler normally; on attempt `n`, the controller expires the claimed job instead of invoking its handler. PostgreSQL supervision performs the terminal failure and dead lettering. A job that succeeds earlier completes normally.

`expireIn(queue, duration)` takes an Effect `Duration.Input`, such as `"1 second"`, and sets the expiry of subsequent sends, rounded up to whole seconds. Durations below one second or nonfinite durations fail with `PgBossTestingError` (`operation: "expireIn"`). Earlier sends retain their expiry, and later calls and duplicate-ID sends do not change stored jobs. Both expiry controls also apply to runs sent by `trigger(schedule)`. It can be combined with `expireAfter`: one sets each attempt's time budget, the other limits attempts. A stuck handler is interrupted at its deadline, and the same worker can fetch its retry after pg-boss fails the attempt. The testing expiry hooks support only the pg-boss schema version they were written for and fail with a message naming it on any other.

`runDueNow(queue)` makes future jobs in the queue's `created` or `retry` state due at the database's current time and wakes local workers. It includes delayed sends (`startAfter`), native retries and `RetryAt` deferrals. Yield `runUntilIdle()` afterwards before observing handler results; future jobs do not hold that wait open. It leaves active and terminal jobs and other queues unchanged.

`deferred(queue)` returns waiting deferrals as `{ at: DateTime.Utc, reason: string }[]`. `runDeferredNow(queue)` pulls those jobs forward to the database’s current time and wakes local workers without waiting for their original due time. Read `revision` before reading deferrals and use `waitForChange(revision)` as with other controls.

`checkBatchWindow(queue, millisecondsPerJob)` checks that the declared sequential batch fits strictly inside the stored queue expiry window. `schemaVersion` reads the installed version, and `checkSchemaVersion(expected)` fails when it differs. Import `PgBossTestingError` and `PgBossWaitError` from `@shivaedev/test-kits/jobs/error.ts`. Test control, read and check failures use `PgBossTestingError` with `operation`, optional `queue` and a redacted `original`.

`snapshot(queues)` reads the unfinished jobs of several queues in one query, so the result is one consistent PostgreSQL snapshot. It returns jobs in the `created`, `retry`, `active` and `failed` states, never completed ones, oldest first by creation. A waiting `RetryAt` job reads as `deferred` while its `startAfter` is in the future; once due, it reads as `retry` until claimed. A retry after a handler failure reads as `retry` even when its next attempt is in the future. Each entry has the job's `id`, `queue` (the definition's name), `state`, `startAfter` as a UTC `DateTime` and `data` decoded by that queue's Schema. Only unfinished rows are decoded, so a completed job whose stored data the Schema no longer accepts does not fail the read; invalid unfinished data fails with `PgBossPayloadError`.

`runUntilIdle()` runs the controller's workers until every registered queue is idle and returns the jobs that failed while it ran. It discovers queues from the jobs registered in the controller's Layer, including producer-only definitions and schedules. `runUntilIdle(queues)` runs them until only the queues it names are idle, and returns only those queues' failures, so a story can work some queues while a job in another queue stays held, for example on a fake provider's hold. It completes when none of those queues has an active job or an unblocked job ready to fetch, including work claimed by another client. Ready jobs keep it running even when no local worker runs them. A terminal native worker timeout lets it complete after pg-boss fails the job. Jobs whose `startAfter` is in the future do not hold it open. While a local fetched batch has no settlement yet, it reads nothing and waits for the next local change; otherwise it checks PostgreSQL on local changes and committed job-change notifications from other clients. On every change it also wakes the workers of this controller's client, so a retry or a newly enqueued job is fetched at once instead of after the worker's polling interval. On a controller whose runtime only produces jobs, there is nothing to wake and it just waits for idle.

It succeeds with one `{ queue, id, failure }` entry per job that reached `failed` during the run, ordered by queue name, with `failure` holding the stored failure's message. Jobs that had already failed before the run are left out. Read a failed job's decoded payload with `jobs(queue, { id })`. A kit settles by yielding `runUntilIdle()` and then reading results once, with no timeout of its own: it gives up after 20 seconds on the caller's Effect clock and fails with `PgBossWaitError`, whose message names each unfinished job in the queues it waited for with its state and, unless it is active, its stored failure. As with any idle snapshot, a producer can enqueue more work after it returns.

```ts
const failed = yield* testing.runUntilIdle();
// [{ queue: "send-email", id: "<id>", failure: "smtp down" }]
```

A kit can also capture `revision` before reading jobs and yield `waitForChange(revision)` when its condition is unmet. The wait resumes after a local send, settlement or worker fetch, and when a local worker returns to idle as `runUntilIdle()` defines it, including terminal native worker timeouts. It also resumes immediately if a change occurred between the read and the wait. Local deferral settlements advance its revision before the worker continues the batch. It also observes committed job-change notifications from other clients through the inspection service. Future scheduled work and external writes that emit no job notification need their own wake source. Stories should retain a bounded test timeout.

`untilJob(queue, id, state)` waits that way for one job: it reads the job, waits for the next change when the job is in another state, and returns the job with `data` decoded through the queue's Schema once it reaches `state`. It also accepts `{ name, schema: Schema.Null }` for a triggered schedule's run. `fetchesPass(queue, n)` completes once `n` worker fetches on the queue that began after the wait started have finished, whether or not they claimed anything, so a story can show that a job stayed untaken by fetches that could have claimed it. Each fetch also counts as a change for `waitForChange`. Both waits give up after `within` (default 20 seconds) on the caller's Effect clock, so a story forks the wait and advances its `TestClock` to exercise a timeout, and fail with `PgBossWaitError`, whose message names what the wait expected and what it last saw:

```ts
yield* testing.untilJob(SendEmail, id, "completed", { within: "5 seconds" });
// Gave up after 5s waiting until job <id> in send-email is completed; last seen: retry
```

### Host processes and query observations

Import `hostProcess`, `hostProcessReadouts`, `hostTime` and the child channel helpers from their modules under `@shivaedev/test-kits/host/`. The [host guide](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme) describes real-process setup and lifecycle observations. `hostTime` provides SQL’s `WorkerReleaseClock` scheduling port with the story’s controlled clock. Query observations use `settledQueries` from `@shivaedev/test-kits/contract/settledQueries.ts`; signed webhook senders use `deliverWebhook` from `@shivaedev/test-kits/webhooks/deliver.ts`.

### Commands for stand-in spawners

A kit that stands in for the `ChildProcessSpawner` the code under test takes changes the commands that code hands it before the real spawner starts them: it points `psql` at a container, puts a stub tool on `PATH`, or swaps a command for a Node child that stays open so the story can interrupt it. `@shivaedev/test-kits/process/commands.ts` makes those changes, so a stand-in spawner never imports `ChildProcess` itself:

- `rewriteCommand(command, { env })` adds variables to any command's environment, replacing those with the same name.
- `rewriteCommand(command, { command, args, env })` changes a single command's executable or arguments and keeps its other options.

```ts
const stubbed = ChildProcessSpawner.make((command) => spawner.spawn(rewriteCommand(command, { env: { PATH: stubs } })));
```

### Development setup

Install `@shivaedev/test-kits` as a development dependency alongside `effect`, Better Auth and the runtime packages used by the kit. The package depends on `@shivaedev/test-story` and `@shivaedev/test-sql`; runtime packages are peers. [Phones](#phones) also need `@shivaedev/native`, `@capacitor/core` and `@aparajita/capacitor-secure-storage`, and each part's fake its plugin, which are optional peers. The [story-testing skill](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/story-testing/SKILL.md) describes how to compose an application's facade and prove its behavior.
