# Phones

For someone whose story is about the application installed on a phone. The story's page becomes the page inside the app, and only the phone's plugins are fake: the app's own phone entry, its auth client, HTTP and the socket run for real. The fakes show how the application uses a plugin. They prove nothing about the plugin or about a real phone.

## Open the app

The kit runs in test-story's DOM environment. `installedPhone` holds the app, and `opens()` starts it as a tap on its icon does:

```ts
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { installedPhone } from "@shivaedev/test-kits/native/installedPhone.ts";

export function installedOn(system: PhoneSystem) {
	return phoneStory.trait("phone", `a person opens the app on ${system}`, function* (engine) {
		engine.phone = yield* installedPhone({
			app: nativeApp,
			client: () => connectionActivity(clientModules()),
			host: engine.host.url,
			start: startPhone,
			system,
		});
		yield* engine.phone.opens();
	});
}
```

- `app` is the application's `defineNativeApp` declaration, and `host` the address where the story's host listens. The page has the origin of the installed app and follows the browser's rules for it, so an answer that the host does not share with the app is refused here as well.
- `start` is [the app's own phone entry](https://github.com/ShivaeDev/platform/tree/main/packages/native#start-the-app-on-the-phone), which leaves its scope to the caller and gives back React's root. It runs once for every page that the phone loads, and each of them gets a `#root` and a client of its own.
- `client` is [the app's client, watched](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md#open-the-whole-app). Leave it out for screens that talk to no server.

The page ends with the story. `opens()` fails with `NativeFailed` as the entry does. A story about a phone that is locked or silent when the app starts sets that up between `installedPhone` and `opens()`.

`phone.driver(story.tell)` is the `screenDriver` of whichever page is open. It already waits for the phone, the client and the updates.

The verbs that every app needs come with their story lines. Spread them into yours:

```ts
import { phoneOf } from "@shivaedev/test-kits/native/adapters/phoneOf.ts";
import { phoneSteps } from "@shivaedev/test-kits/native/phoneSteps.ts";

verbs: (engine, story) => ({
	...phoneSteps(engine, story.tell),
	turnsPhone: () => {
		story.tell("the person turns the phone");
		return phoneOf(engine).happens(phoneOf(engine).turns());
	},
}),
```

They read `phone`, `tabs` and `updates` from the engine when they run, so a trait can still set them:

- `pressesBack()`, `resumes()`, `closesAndReopens()` and `opensLink(link, app)`, where `app` is `"open"` or `"closed"`.
- `tapsTab(title)` also waits until the [tab bar](#the-tab-bar) would have jumped back from a tap that the app did not follow.
- `hostPublishes(name, options?)` serves a new [page](#updates-of-the-page), and `restartsIntoNewPage()` loads it after the person restarted the app into it.

A verb of your own about the phone goes through `happens`, as above, which lets React and the screen finish. `phoneOf(engine)` is the phone, and fails the story when no trait installed one.

`link` is the link that starts the app. `login` is what an earlier run saved. `sessionLogin` reads it out of a minted session's cookies:

```ts
import { sessionLogin } from "@shivaedev/test-kits/identity/sessionCookie.ts";

const { cookies } = yield* mintUser(AppAuth, { origin: host.url }, "alice");
const login = sessionLogin(cookies);
```

## What the person and the phone do

A verb whose name says it all is not in the table. Those are `resumes`, `goesToBackground`, `turns`, `opensLink`, `opensKeyboard` and `closesKeyboard`.

| Verb                      | What to know                                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pressesBack()`           | Android only. As on Android, a page that a link left does not count                                                                                    |
| `closesAndReopens(link?)` | The app goes to the background, the phone ends it, and the person or the link opens it again. What was stored stays                                    |
| `leavesSignInPage(link?)` | Google's page, whose address is `signInPage()`, leads back to the app with that link, or the person closes it                                          |
| `reloadsPage()`           | The page loads again in the same app, or the one that an update has switched to                                                                        |
| `reinstalls()`            | An iPhone keeps the login and Android does not. Both lose what the page stored                                                                         |
| `locksStorage(locked)`    | Android refuses to read the login of a locked phone, and an iPhone says that there is none                                                             |
| `slowsStorage(duration)`  | Every answer of the secure storage takes that long on the story's clock; `undefined` ends it                                                           |
| `spoilsLogin()`           | Android can no longer decrypt the login, until it is removed or replaced                                                                               |
| `silences(plugin)`        | `"app"`, `"bars"`, `"storage"`, or `"page"` for an iPhone's safe area, answers nothing. `asked` completes at the first call, and `ends` lets it answer |
| `holdsNextAnswer(path)`   | The host's next answer on that path waits. `arrived` completes when it is on its way, and `release` lets it through                                    |

`closesAndReopens`, `reloadsPage` and `reinstalls` end the open page and start the app again until its screen has settled, so they need no `happens`. `closes()` only ends it.

Of the readouts, `savedLogin()` shows the login in secure storage, `loginLeavesPhone()` whether it could reach another phone through a backup or a sync, and `inFront()` whether the app is still in front. `bars()` and `barsBackground()` show what the page told the system about its edges; an iPhone is never told the background, so there it is `undefined`. `safeAreaBottom()` is the space that an iPhone keeps free at the bottom of the page; on Android it is 0.

## Optional parts

An app with [optional parts](https://github.com/ShivaeDev/platform/tree/main/packages/native#choose-optional-parts) hands the phone a fake for each. An app without a part needs neither its fake nor its plugin:

```ts
import { fakeStore } from "@shivaedev/test-kits/native/adapters/fakeStore.ts";
import { fakeHaptics } from "@shivaedev/test-kits/native/fakeHaptics.ts";

const haptics = fakeHaptics();
const store = fakeStore({ app: nativeApp, newerVersion: true });
engine.phone = yield* installedPhone({ app: nativeApp, client, host: host.url, parts: [haptics, store], start, system });
```

`haptics.taps()` lists the strength of each tap, and `haptics.breaks()` makes the plugin refuse every call. The store, the updates and the tab bar take `broken: "refuses"` for a plugin that refuses every call, and `broken: "silent"` for one that never answers.

### The store

`fakeStore` is Google Play or the App Store, after the phone's `system`. `installedFrom: "elsewhere"` is a build that did not come from it, which only Play notices. `inApp: false` is an update that Play does not download inside the app.

- `publishes()` puts a newer version into the store. The app learns of it when the person returns.
- `personAccepts()` and `personDeclines()` answer Play's dialog, and fail the story when none is open.
- `finishesDownload()`, `failsDownload()` and `fillsStorage()` decide how the download goes. A full phone cannot install what it downloaded.
- `goesOffline(offline)` cuts the store off. After `holdsNextAnswer()`, the next question waits for `answersLate()`, which tells what the store knew when it was asked.
- `page()` is the store page that the app opened, and `runningVersion()` turns from `"old"` to `"new"` when the app restarts into the update.

### Notifications

`fakePush` from `@shivaedev/test-kits/native/adapters/fakePush.ts` is what the page sees of the phone's notifications with the [`push` part](https://github.com/ShivaeDev/platform/tree/main/packages/native#send-notifications). `permission` is what the person answered at an earlier start. `asksPerson: false` is Android 12 or older, which never asks, and `opensSettings: false` a store build from before the app could open the phone's settings.

- `personAnswers("allows")` answers the phone's question, and fails the story when none is open. `personSets("denied")` changes the permission in the settings, and the app learns of it when the person returns.
- `changesToken(token)` gives the phone another address, and `givesNoToken(reason)` makes later registrations fail.
- `settingsOpened()` counts how often the app opened the phone's settings, and `kindsInSettings()` lists the kinds of news that Android's settings name.
- `questions()` lists how each question was answered, with `"waits"` for an open one, and `addresses()` the address of each registration. One that `changesToken` hands out is missing until the app registers again.

A tap on a notification is a link: `phone.opensLink(pushLink(nativeApp, "/notes/fern"))` with `pushLink` from `@shivaedev/native/pushLink.ts`. Give the link to `closesAndReopens` when the app was closed.

### Updates of the page

`fakeUpdates` is the updater's plugin of the [`updates` part](https://github.com/ShivaeDev/platform/tree/main/packages/native#update-the-page-without-a-store-release), together with the pages that the host serves. It signs them with a key of its own, so start its `app` instead of yours:

```ts
import { fakeUpdates } from "@shivaedev/test-kits/native/adapters/fakeUpdates.ts";

const updates = yield* fakeUpdates({ app: nativeApp, build: 3 });
engine.phone = yield* installedPhone({
	app: nativeApp,
	client: () => connectionActivity(clientModules()),
	host: host.url,
	start: (client) => startPhone(client, updates.app),
	system,
	updates,
});
```

`build` is the number of the installed store build. A page asks its host for an update only after it has stood for a while, so every opening moves the story's clock by two seconds.

A page that an update switches to while the app starts is loaded at once. When the person restarts the app into it on the screen, `restarts()` lists one more: call `restartsIntoNewPage()`, and `running()` then names the new page.

- `publishes(name, options?)` serves a new page. `minimumBuild` reserves it for newer store builds, `capacitor` says which major version of Capacitor it was built with, and `forged` makes one that no phone may take. The `withdrawn` it returns serves the page before again.
- `damagesDownloads(damages)`, `goesOffline(offline)` and `refusesRestarts(refuses)` go wrong until you pass `false`.
- `installsStoreBuild(build, name)` installs another build with its own page. The phone then drops the pages it had downloaded, unless the number is the same.
- `phoneWaitsForPage()` ends the phone's wait for a new page to start. It is `true` when the page was rolled back; open the app again with `closesAndReopens()`. A page counts as started once the app confirms it, so a page that never starts needs a render of its own that draws nothing.
- `holds()` lists the pages on the phone with their status, and `storeOpened()` says whether the app opened its store page. With `public: false` the App Store does not have the app yet, and `leftFor()` is the address of the app that the phone opened instead.

### The tab bar

`fakeTabBar` is the phone's own bar for the `tabBar` part:

```ts
import { fakeTabBar } from "@shivaedev/test-kits/native/adapters/fakeTabBar.ts";

const tabs = fakeTabBar();
engine.tabs = tabs;
engine.phone = yield* installedPhone({ app: nativeApp, client, host: host.url, parts: [tabs], start, system });
```

`bar()` shows what the person sees, or `undefined` without a bar, and `seen()` what stood there after each call. `taps(title)` is the tap alone, and one on a tab that is not there fails the story. `breaks("refuses")`, `breaks("silent")` and `breaks(undefined)` change the plugin during the story, and after `holdsNextCall()` the calls wait for `answersLate()`.

The options play the differences between phones. `iosVersion: 18` lays the bar over the page as Android does, while iOS 26 adds it to the page's safe area and reports no height. `reportsTurn` says when the plugin reports the height after a turn. `left` is the tab in the bar of a page that has loaded again since, because the phone keeps the bar longer than the page.
