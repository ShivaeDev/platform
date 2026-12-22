# Phones

For someone whose story is about the application installed on a phone. The story's page becomes the page inside the app, and only the phone's plugins are fake: the app's own phone entry, its auth client, HTTP and the socket run for real. The fakes show how the application uses a plugin. They prove nothing about the plugin or about a real phone.

## Open the app

The kit runs in test-story's DOM environment. Start the app through an entry that leaves its scope to the caller, as [the native package shows it](https://github.com/ShivaeDev/platform/tree/main/packages/native#start-the-app-on-the-phone), so that the story can end the app:

```ts
import { fakePhone } from "@shivaedev/test-kits/native/adapters/fakePhone.ts";

const phone = yield* fakePhone({ app: nativeApp, host: host.url, system: "iOS" });
const scope = yield* Scope.make();
yield* act(startPhone(container).pipe(Effect.provide(phone.layer), Scope.provide(scope)));
```

`app` is the application's `defineNativeApp` declaration, and `host` the address where the story's host listens. The page has the origin of the installed app and follows the browser's rules for it, so an answer that the host does not share with the app is refused here as well. Give `phone.pending` to `screenDriver` as its `transport`.

`link` is the link that starts the app. `login` is what an earlier run saved. A minted session's cookie holds it URL-encoded:

```ts
const { cookies } = yield* mintUser(AppAuth, { origin: host.url }, "alice");
const login = decodeURIComponent(sessionCookie(cookies)?.value ?? "");
```

## What the person and the phone do

A verb whose name says it all is not in the table. Those are `resumes`, `goesToBackground`, `turns`, `opensLink`, `opensKeyboard` and `closesKeyboard`.

| Verb                      | What to know                                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pressesBack()`           | Android only. As on Android, a page that a link left does not count                                                                                    |
| `closesAndReopens(link?)` | The phone ended the app, and the person or the link opens it again. What was stored stays                                                              |
| `reloadsPage()`           | The page loads again in the same app                                                                                                                   |
| `reinstalls()`            | An iPhone keeps the login and Android does not. Both lose what the page stored                                                                         |
| `locksStorage(locked)`    | Android refuses to read the login of a locked phone, and an iPhone says that there is none                                                             |
| `slowsStorage(duration)`  | Every answer of the secure storage takes that long on the story's clock; `undefined` ends it                                                           |
| `spoilsLogin()`           | Android can no longer decrypt the login, until it is removed or replaced                                                                               |
| `silences(plugin)`        | `"app"`, `"bars"`, `"storage"`, or `"page"` for an iPhone's safe area, answers nothing. `asked` completes at the first call, and `ends` lets it answer |
| `holdsNextAnswer(path)`   | The host's next answer on that path waits. `arrived` completes when it is on its way, and `release` lets it through                                    |

Before `closesAndReopens`, `reloadsPage` and `reinstalls`, unmount the app and close its scope. Afterwards, start it again.

Of the readouts, `savedLogin()` shows the login in secure storage, `loginLeavesPhone()` whether it could reach another phone through a backup or a sync, and `inFront()` whether the app is still in front. `bars()` and `barsBackground()` show what the page told the system about its edges; an iPhone is never told the background, so there it is `undefined`. `safeAreaBottom()` is the space that an iPhone keeps free at the bottom of the page; on Android it is 0.

## Optional parts

An app with [optional parts](https://github.com/ShivaeDev/platform/tree/main/packages/native#choose-optional-parts) hands the phone a fake for each. An app without a part needs neither its fake nor its plugin:

```ts
import { fakeStore } from "@shivaedev/test-kits/native/adapters/fakeStore.ts";
import { fakeHaptics } from "@shivaedev/test-kits/native/fakeHaptics.ts";

const haptics = fakeHaptics();
const store = fakeStore({ app: nativeApp, newerVersion: true });
const phone = yield* fakePhone({ app: nativeApp, host: host.url, parts: [haptics, store] });
```

`haptics.taps()` lists the strength of each tap, and `haptics.breaks()` makes the plugin refuse every call. The store, the updates and the tab bar take `broken: "refuses"` for a plugin that refuses every call, and `broken: "silent"` for one that never answers.

### The store

`fakeStore` is Google Play or the App Store, after the phone's `system`. `installedFrom: "elsewhere"` is a build that did not come from it, which only Play notices. `inApp: false` is an update that Play does not download inside the app.

- `publishes()` puts a newer version into the store. The app learns of it when the person returns.
- `personAccepts()` and `personDeclines()` answer Play's dialog, and fail the story when none is open.
- `downloads(share)`, `finishesDownload()`, `failsDownload()` and `fillsStorage()` decide how the download goes. A full phone cannot install what it downloaded.
- `goesOffline(offline)` cuts the store off. After `holdsNextAnswer()`, the next question waits for `answersLate()`, which tells what the store knew when it was asked.
- `page()` is the store page that the app opened, and `runningVersion()` turns from `"old"` to `"new"` when the app restarts into the update.

### Notifications

`fakePush` from `@shivaedev/test-kits/native/adapters/fakePush.ts` is what the page sees of the phone's notifications with the [`push` part](https://github.com/ShivaeDev/platform/tree/main/packages/native#send-notifications). `permission` is what the person answered at an earlier start. `asksPerson: false` is Android 12 or older, which never asks.

- `personAnswers("allows")` answers the phone's question, and fails the story when none is open. `personSets("denied")` changes the permission in the settings, and the app learns of it when the person returns.
- `changesToken(token)` gives the phone another address, and `givesNoToken(reason)` makes later registrations fail.
- `questions()` lists how each question was answered, with `"waits"` for an open one, and `addresses()` the address of each registration. One that `changesToken` hands out is missing until the app registers again.

A tap on a notification is a link: `phone.opensLink(pushLink(nativeApp, "/notes/fern"))` with `pushLink` from `@shivaedev/native/pushLink.ts`. Give the link to `closesAndReopens` when the app was closed.

### Updates of the page

`fakeUpdates` is the updater's plugin of the [`updates` part](https://github.com/ShivaeDev/platform/tree/main/packages/native#update-the-page-without-a-store-release), together with the pages that the host serves. It signs them with a key of its own, so start its `app` instead of yours:

```ts
import { fakeUpdates } from "@shivaedev/test-kits/native/adapters/fakeUpdates.ts";

const updates = yield* fakeUpdates({ app: nativeApp, build: 3 });
const phone = yield* fakePhone({ app: updates.app, host: host.url, parts: [updates] });
yield* act(startPhone(container).pipe(Effect.provide(phone.layer), Scope.provide(scope)));
```

`build` is the number of the installed store build. Give `updates.pending` to `screenDriver` as its `pending`.

The story's document cannot load another page. When `restarts()` lists one more, the phone has switched: unmount the app, yield `updates.loadsStartedPage()` and `phone.reloadsPage()`, and start the app again. `running()` then names the new page.

- `publishes(name, options?)` serves a new page. `minimumBuild` reserves it for newer store builds, and `forged` makes one that no phone may take. The `withdrawn` it returns serves the page before again.
- `damagesDownloads(damages)`, `goesOffline(offline)` and `refusesRestarts(refuses)` go wrong until you pass `false`.
- `installsStoreBuild(build, name)` installs another build with its own page. The phone then drops the pages it had downloaded, unless the number is the same.
- `phoneWaitsForPage()` ends the phone's wait for a new page to start. It is `true` when the page was rolled back; start the app again, as after a restart. A page counts as started once the app confirms it, so a page that never starts needs a render of its own that draws nothing.
- `holds()` lists the pages on the phone with their status, and `storeOpened()` says whether the app opened its store page.

### The tab bar

`fakeTabBar` is the phone's own bar for the `tabBar` part:

```ts
import { fakeTabBar } from "@shivaedev/test-kits/native/adapters/fakeTabBar.ts";

const tabs = fakeTabBar();
const phone = yield* fakePhone({ app: nativeApp, host: host.url, parts: [tabs] });
yield* act(tabs.taps("Tags"));
```

`bar()` shows what the person sees, or `undefined` without a bar, and `seen()` what stood there after each call. A tap on a tab that is not there fails the story. `breaks("refuses")`, `breaks("silent")` and `breaks(undefined)` change the plugin during the story, and after `holdsNextCall()` the calls wait for `answersLate()`.

The options play the differences between phones. `iosVersion: 18` lays the bar over the page as Android does, while iOS 26 adds it to the page's safe area and reports no height. `reportsTurn` says when the plugin reports the height after a turn. `left` is the tab in the bar of a page that has loaded again since, because the phone keeps the bar longer than the page.
