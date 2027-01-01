# Phones

For a story about the app installed on a phone. Only the phone's plugins are fake: the app's own phone entry, its sign-in, HTTP and the socket run for real. The fakes show how the app uses a plugin and prove nothing about the plugin or about a real phone.

## Open the app

`installedPhone` holds the app, and `opens()` starts it as a tap on its icon does:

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

- `app` is the app's `defineNativeApp` declaration, and `host` the address where the story's host listens.
- `client` is the app's client, watched so that the waits know when it is done. Leave it out for an app that talks to no server.
- `start` is [the app's own phone entry](https://github.com/ShivaeDev/platform/tree/main/packages/native#start-the-app-on-the-phone), and runs once for every page that the phone loads. It gives back React's root. An app that draws with Effect UI builds its Layer there and gives back `{ unmount: () => undefined }`, as [the notes app of `native`](https://github.com/ShivaeDev/platform/blob/main/packages/native/src/test-support/shell/ui/drawnByEffect.ts) does.

A phone that is locked or silent when the app starts is set up between `installedPhone` and `opens()`. `phone.driver(story.tell)` is the `screenDriver` of whichever page is open, and it waits for the phone and the client as well.

`link` is the link that starts the app, and `login` what an earlier run saved. To start signed in, give it `sessionLogin(cookies)` from `@shivaedev/test-kits/identity/sessionCookie.ts`, with the cookies of a [minted session](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/sign-in.md#start-signed-in).

## Move the phone

`phoneSteps` has the verbs that every app needs, such as `pressesBack`, `closesAndReopens`, `opensLink` and `tapsTab`. Spread them into yours:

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

They read `phone`, `tabs` and `updates` from the engine when they run, so a trait can still set them. A verb of your own goes through `happens`, which waits until the screen has finished. `closesAndReopens`, `reloadsPage` and `reinstalls` wait by themselves.

These verbs of the phone do more than their name says:

| Verb                      | What to know                                                                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `leavesSignInPage(link?)` | Google's page, whose address is `signInPage()`, leads back to the app with that link. Without one, the person closes the page |
| `reinstalls()`            | An iPhone keeps the login and Android does not. Both lose what the page stored                                                |
| `locksStorage(locked)`    | Android refuses to read the login of a locked phone, and an iPhone says that there is none                                    |
| `spoilsLogin()`           | Android can no longer decrypt the login, until it is removed or replaced                                                      |
| `silences(plugin)`        | That plugin answers nothing. `asked` completes at the first call, and `ends` lets it answer                                   |
| `holdsNextAnswer(path)`   | The host's next answer on that path waits. `arrived` completes when it is on its way, and `release` lets it through           |

## Optional parts

An app with [optional parts](https://github.com/ShivaeDev/platform/tree/main/packages/native#choose-optional-parts) hands the phone a fake for each, and keeps the fake on the engine for its verbs:

```ts
import { fakeStore } from "@shivaedev/test-kits/native/adapters/fakeStore.ts";
import { fakeHaptics } from "@shivaedev/test-kits/native/fakeHaptics.ts";

const haptics = fakeHaptics();
const store = fakeStore({ app: nativeApp, newerVersion: true });
engine.phone = yield* installedPhone({ app: nativeApp, client, host: host.url, parts: [haptics, store], start, system });
```

The store, the updates and the tab bar take `broken: "refuses"` for a plugin that refuses every call, and `broken: "silent"` for one that never answers.

- **The store**, `fakeStore`, is Google Play or the App Store, after the phone's `system`. The app learns of a version that `publishes()` adds when the person returns to it.
- **Notifications**, `fakePush` from `@shivaedev/test-kits/native/adapters/fakePush.ts`. `asksPerson: false` is Android 12 or older, which never asks for permission. A tap on a notification is a link: `phone.opensLink(pushLink(nativeApp, "/notes/fern"))`, with `pushLink` from `@shivaedev/native/pushLink.ts`, or the same link given to `closesAndReopens` when the app was closed.
- **The tab bar**, `fakeTabBar` from `@shivaedev/test-kits/native/adapters/fakeTabBar.ts`. Set it as `engine.tabs` too, and use the verb `tapsTab`: it waits until the bar would have jumped back from a tap that the app did not follow, and `taps` does not. `iosVersion: 18` lays the bar over the page as Android does, while iOS 26 adds it to the page's safe area.

## Updates of the page

`fakeUpdates` is the plugin of the [`updates` part](https://github.com/ShivaeDev/platform/tree/main/packages/native#update-the-page-without-a-store-release) together with the pages that the host serves. **It signs them with a key of its own, so start its `app` instead of yours:**

```ts
import { fakeUpdates } from "@shivaedev/test-kits/native/adapters/fakeUpdates.ts";

const updates = yield* fakeUpdates({ app: nativeApp, build: 3 });
engine.updates = updates;
engine.phone = yield* installedPhone({
	app: nativeApp,
	client: () => connectionActivity(clientModules()),
	host: host.url,
	start: (client) => startPhone(client, updates.app),
	system,
	updates,
});
```

`build` is the number of the installed store build. Every opening moves the story's clock by two seconds, because a page asks for an update only after it has stood for a while.

`hostPublishes(name)` from `phoneSteps` serves a new page, and `restartsIntoNewPage()` loads it after the person restarted the app into it. `updates.running()` then names it. `minimumBuild` reserves a page for newer store builds, and `forged` makes one that no phone may take.

`phoneWaitsForPage()` ends the phone's wait for a new page to start, and is `true` when the phone went back to the page before. Open the app again with `closesAndReopens()` after that. A page counts as started once the app confirms it, so a story about one that never starts gives `start` a render that draws nothing.
