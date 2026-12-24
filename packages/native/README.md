# @shivaedev/native

Your web application as an installed app on Android and iPhone. You declare the app once, and everything both systems and your host have to know about it is made from that declaration.

## Why you want this

A phone app that shows your web application has an identity of its own, and it is written down in two native projects, in your auth and on your site. When one copy is wrong nothing complains: the phone ignores your links, or the sign-in is refused. Write the facts once:

```ts
import { defineNativeApp } from "@shivaedev/native/defineNativeApp.ts";

export const nativeApp = defineNativeApp({
	id: "com.example.notes",
	name: "Notes",
	origin: "https://notes.example.com",
	background: "#0d1117",
	icon: "native/icon.png",
	mark: "native/mark.png",
	collects: ["Name", "EmailAddress", "UserID"],
	association: {
		appleTeam: "ABCDE12345",
		links: ["/join/*", "/reset-password"],
		playCertificates: [],
	},
});
```

One command makes the Android and iOS projects from it, and another brings a signed build to your testers:

```sh
pnpm shivaedev-native sync
pnpm shivaedev-native release ios --build 8 --version 1.2.0
```

## Declare the app

The declaration above lives in `src/nativeApp.ts`. The browser, the server and the command all read that file, so keep it plain data. A wrong value stops the program that imports it, and the message names the place.

Two values are for good once people have the app. A store never lets you change the `id`, and the logins and saved data on the phones belong to the `origin`.

- **`background`** is the color until the page draws. After that the page's own background counts.
- **`icon`** and **`mark`** are PNG files of 1024x1024 pixels. The icon has no alpha channel, because the App Store refuses one. The mark is the artwork alone on a transparent ground, inside a centered circle 60% as wide as the picture, because Android crops the rest.
- **`collects`** names the data the app collects, in the words of Apple's privacy manifest. The manifest then says that each is linked to the person, serves the app itself and is not used for tracking.
- **`association`** connects the app to your site: which links open the app, and that both share saved passwords. `playCertificates` stays empty until [the first Android release](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/releasing.md#the-first-android-release).
- **`appScheme: true`** lets links such as `com.example.notes://settings` open the app, for a sign-in that comes back from the system browser. The debug build on Android answers to `com.example.notes.debug`.

## Start the app on the phone

The phone gets an entry of its own beside the web's, in `src/client/startPhone.tsx`:

```tsx
import { startNative } from "@shivaedev/native/client/startNative.ts";
import { makeAuth } from "@shivaedev/react/client/adapters/makeAuth.ts";
import { startClient } from "@shivaedev/react/client/start.ts";
import { App } from "#client/App.tsx";
import { nativeApp } from "#nativeApp.ts";

export function startPhone() {
	return startNative(nativeApp, ({ credential }) => startClient(<App auth={makeAuth({ credential })} />));
}
```

`credential` is the login in the phone's secure storage; leave it out on the web. The requests go to your host in both: on the web the page's own origin, on the phone the `origin` you declared, which `startNative` names before it calls you.

The page's entry, `src/client/main.tsx`, chooses between the two:

```tsx
import { startWithRetry } from "@shivaedev/react/client/startWithRetry.ts";

const start = Effect.gen(function* () {
	if (import.meta.env.MODE === "native") {
		const { startPhone } = yield* Effect.promise(() => import("#client/startPhone.tsx"));
		return yield* startWithRetry(startPhone());
	}
	startClient(<App auth={makeAuth()} />);
});

void Effect.runPromise(start);
```

- **Keep the `import()` inside the condition.** Otherwise the website ships the phone's code too.
- **`startWithRetry` keeps the app running.** When the phone's storage does not answer, the person reads that the app could not open and gets a Try again button, which starts it again.
- **For a screen of your own**, pass a component as its second argument. It gets `retry`, which starts the app again, and `retrying`, which is `true` until that start has ended.

An app from `create-app` already has the rest of this step. In another app, `import.meta.env` needs `"vite/client"` among the `types` in `tsconfig.json`. Load the safe areas in the stylesheet that both builds share, and let `index.html` say `viewport-fit=cover`:

```css
@import "@shivaedev/native/safe-area.css";
```

## Connect the host

The app's page comes from the phone and not from your host, so the host has to admit it. `nativeOrigins` lets it sign in:

```ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { nativeOrigins } from "@shivaedev/native/nativeOrigins.ts";
import { nativeApp } from "#nativeApp.ts";

export const AppAuth = defineAuth({ nativeOrigins: nativeOrigins(nativeApp), options: {} });
```

`nativeAssociation` serves the two files by which the phones know that app and site belong together. Without `association` in the declaration it serves nothing:

```ts
import { nativeAssociation } from "@shivaedev/native/server/nativeAssociation.ts";

return { routes: Layer.mergeAll(mounted.routes, nativeAssociation(nativeApp)), sessions } satisfies WebOptions;
```

The page's address on the phone is `app.` before your host without its `www.`, here `app.notes.example.com`. Serve nothing there: Android answers every request to it from the app.

## What your screens have to do

The person stays signed in, and coming back to the app refreshes what is on the screen. Only the first start after an installation on iOS removes a login that an earlier one left in the Keychain, so that person signs in once more.

The rest needs a hand from your pages:

- **A signed-out person starts on `/sign-in`** and never sees a route with `staticData: { marketing: true }` at `/`. Give the page that explains the app a path of its own as well, such as `/about`.
- **An iPhone has no back button.** Every page below the first needs a way back on the screen.
- **Android's back gesture closes an open dialog first**, by [the same rule as in a browser](https://github.com/ShivaeDev/platform/tree/main/packages/react#a-page-and-its-address).
- **The status bar's text is light while `<html>` has the class `dark`.** Give `<body>` a background color, because the area behind the bars takes it, also while the page scrolls.
- **Pad what touches an edge** with `--safe-top`, `--safe-right`, `--safe-bottom` or `--safe-left`. In a browser on a computer they are 0, unless [a frame](https://github.com/ShivaeDev/platform/tree/main/packages/site#frame-the-signed-in-app) lies around the app. In an app from `create-app` the page and its notices already have this, so pad only what you fix to an edge yourself.
- **Stick a header to `top-(--safe-top)`**, not to `top-0`, or it slides under the clock as soon as somebody scrolls. Inside a dialog or a list that scrolls by itself, `top-0` is right.
- **A screen that fills the phone in a color of its own**, such as a celebration, is `fixed inset-0` with a `z-index` of at least 20. Below that, the area behind the clock keeps the page's background.
- **Build a link that leaves the app with [`hostOrigin()`](https://github.com/ShivaeDev/platform/tree/main/packages/react#start-the-app)**, such as an invite. The page's own address means nothing outside the phone.
- **Leave out what only a browser needs**, such as a button that gets the app, while `installedPage()` from `@shivaedev/react/client/hostOrigin.ts` is `true`.

## Run it on a phone

```sh
pnpm shivaedev-native sync
```

`sync` builds the page and writes `android/` and `ios/`, which git ignores. Open them in Android Studio or Xcode and run the app. Run `sync` again after a change to the page, the declaration or a plugin.

Never edit the projects, because the next `sync` puts them back, and never run Capacitor's own `cap`. Native code of your own goes into [a plugin](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/own-plugins.md).

This app talks to your real site. To develop against your computer, name the port of your host, not of Vite:

```sh
pnpm shivaedev-native sync --host http://localhost:3000
adb reverse tcp:3000 tcp:3000
```

An Android device needs the second line after each start; the iPhone simulator does not. The app is then called `Dev Notes`, and no release can be built from it. `sync` without `--host` goes back to the real site. The page's console is in Chrome's `chrome://inspect` or Safari's Develop menu.

## Choose optional parts

Five parts each bring a plugin of the phone. An app ships only those it names:

| Part           | What people get                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `haptics`      | A light tap when something is done                                                                                                |
| `push`         | [Notifications](#send-notifications), with buttons                                                                                |
| `storeUpdates` | An offer when the store has a newer version                                                                                       |
| `tabBar`       | [The phone's own tab bar](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/tab-bar.md) in place of the page's |
| `updates`      | [A fix the hour you deploy it](#update-the-page-without-a-store-release), without a store review                                  |

1. Name it in the declaration: `parts: { haptics: true, storeUpdates: true }`.
2. Run `sync`, then the `pnpm add` command it prints, then `sync` again.
3. Hand it to `startNative` in `startPhone.tsx`, the only file that imports it:

```tsx
import { haptics } from "@shivaedev/native/client/parts/haptics.ts";
import { storeUpdates } from "@shivaedev/native/client/parts/storeUpdates.ts";

startNative(nativeApp, render, { haptics, storeUpdates });
```

The compiler tells you when the two lists differ, as long as `nativeApp` has no type annotation. To remove a part, take it out of both files, `pnpm remove` its plugin and run `sync`.

Screens never import a part. What they use instead, below, does nothing on the web and in an app without the part, so no screen needs a condition.

### Give a light tap

```tsx
import { lightTap } from "@shivaedev/native/client/lightTap.ts";

function save() {
	saveNote.dispatch(draft);
	lightTap();
}
```

### Share a link

`share` opens the phone's own share sheet, and the browser's on the web. It needs no part. Show the button only while `canShare()` is `true`:

```tsx
import * as Atom from "effect/reactivity/Atom";
import { canShare, share } from "@shivaedev/native/client/share.ts";

const shareInvite = Atom.fn<string>()((url) => share({ text: "Join my notes", url }));
```

A person who closes the sheet has done nothing wrong, so `share` succeeds. An Android build from before this function has no sheet, and `canShare()` is `false` there.

### Offer the store's update

```tsx
import { useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import { storeUpdate, updateFromStore } from "@shivaedev/native/client/storeUpdate.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";

const LABELS = { available: "Get the new version", downloading: "Downloading…", none: "", ready: "Restart into the new version" };

export function StoreUpdateBar() {
	const { status } = useAtomValue(storeUpdate);
	const update = useAction(updateFromStore);
	if (status === "none") {
		return null;
	}
	return (
		<aside>
			<button disabled={status === "downloading"} onClick={() => update.dispatch()} type="button">
				{LABELS[status]}
			</button>
			<p role="status">{Option.isSome(update.cause) ? "That did not work. Try again later." : ""}</p>
		</aside>
	);
}
```

`updateFromStore` takes the next step. Android downloads the update while the app stays open and then restarts into it. An iPhone only opens the App Store. Android offers nothing to an app that Google Play did not install, such as a debug build, and an iPhone nothing to an app that is not sold in the United States.

### Send notifications

Google and Apple carry only sealed text that the phone alone can open. The app asks the person when your screen says so, and a button on a notification can answer your host without opening the app. [Notifications](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md) has the setup at Google and Apple, the screen that asks and what your host answers.

### Update the page without a store release

An installed app takes a newer page from your host, checks its signature and uses it at the next start. Only the page changes this way; native code and plugins still need the store.

Text in a form of `useEditor` or `useCreate` is [there again after the restart](https://github.com/ShivaeDev/platform/blob/main/packages/react/README.md#edit-a-record). Text that you keep without such a form is lost, so use one wherever a person types something to save.

A notice offers the new page as soon as it is on the phone. It waits while a [command](https://github.com/ShivaeDev/platform/blob/main/packages/contract/README.md) of your client has no answer yet, so a person who taps "Remove" and then "Restart" still learns whether the removal worked. A sign-in or another call through [`authCall`](https://github.com/ShivaeDev/platform/blob/main/packages/identity/README.md) counts in the same way. A request that you send yourself with `fetch` does not hold the update.

**When a change needs something native that older builds lack, raise `minimumBuild` in the same commit.** Otherwise the new page breaks on every phone that takes it. [Page updates](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/page-updates.md) has the setup, the offer on the screen, rolling back and what to do when the key is lost.

## Put widgets on the home screen

People see the app's newest facts without opening it, and a button on a widget can do something at once. You draw the widgets in Kotlin and Swift; Android takes them from your own plugin, and for an iPhone you name their folder in the declaration. [Widgets](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/widgets.md) has the steps.

## Release to testers

On a Mac, from a checkout with everything in a commit:

```sh
pnpm shivaedev-native release android --build 8 --version 1.2.0
pnpm shivaedev-native release ios --build 8 --version 1.2.0
```

`--version` is what people see. `--build` has to be higher than every build the store has. The command first lists everything that is missing, then builds, signs, compares the signed file with your declaration and uploads it to Google Play's internal testing or to TestFlight. It never releases to the public; you do that in the store.

`--dry-run` does everything but the upload. [Releasing](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/releasing.md) has the accounts and keys you need once, the first release for each store, and what to do when a release fails.

## Test it

Stories run your real app on `installedPhone` from [`@shivaedev/test-kits`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md), which fakes only the phone's plugins. How the app looks, whether a password manager offers the login and what the system does with a notification show only on a real phone, so look at the app on one before you release it.

## Install

An application on `@shivaedev/platform` already has this package. Do not add Capacitor yourself, because the projects fit one version of it: run `pnpm shivaedev-native sync`, and it prints the `pnpm add` command for everything that is missing.

The storage plugin still asks for Capacitor 8 and works with 9. These lines in `pnpm-workspace.yaml` keep one copy of Capacitor in the app, and without them `pnpm peers check` fails:

```yaml
overrides:
  "@aparajita/capacitor-secure-storage>@capacitor/android": "catalog:"
  "@aparajita/capacitor-secure-storage>@capacitor/app": "catalog:"
  "@aparajita/capacitor-secure-storage>@capacitor/core": "catalog:"
  "@aparajita/capacitor-secure-storage>@capacitor/ios": "catalog:"
```

A library adds it with `pnpm add @shivaedev/native effect`, and `react` where it renders `TabBar`.

Building needs JDK 21 and the Android SDK, or Xcode 27 on a Mac. The app runs on Android 8 and iOS 16.4 or later.
