# @shivaedev/native

Your web application as an installed app on Android and iPhone. You declare the app once, in `src/nativeApp.ts`, and everything that both systems and your host have to know about it is made from that declaration:

```ts
import { defineNativeApp } from "@shivaedev/native/defineNativeApp.ts";

export const nativeApp = defineNativeApp({
	association: {
		appleTeam: "ABCDE12345",
		links: ["/join/*", "/reset-password"],
		playCertificates: [],
	},
	background: "#0d1117",
	collects: ["Name", "EmailAddress", "UserID"],
	icon: "native/icon.png",
	id: "com.example.notes",
	mark: "native/mark.png",
	name: "Notes",
	origin: "https://notes.example.com",
});
```

One command makes the Android and iOS projects from it, and another brings a signed build to your testers:

```sh
pnpm shivaedev-native sync
pnpm shivaedev-native release ios --build 8 --version 1.2.0
```

## Declare the app

**The `id` and the `origin` are for good once people have the app.** A store never lets you change the `id`, and the logins and saved data on the phones belong to the `origin`.

- **`icon`** and **`mark`** are PNG files of 1024x1024 pixels, which an app from `create-app` has in `native/` for you to replace. The mark is the artwork alone on a transparent ground, inside a centered circle 60% as wide as the picture, because Android crops the rest.
- **`collects`** names the data the app collects, in the words of Apple's privacy manifest. The manifest then says that each is linked to the person, serves the app itself and is not used for tracking, so check that this is true.
- **`association`** says which links open the app, and lets app and site share saved passwords. `playCertificates` stays empty until [the first Android release](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/releasing.md#the-first-android-release).
- **`appScheme: true`** lets links such as `com.example.notes://settings` open the app.

## Start the app on the phone

The phone gets an entry of its own beside the web's. In it the app is built with a `credential`, which is the login in the phone's secure storage. So let `src/client/app.ts` export a function `app(auth)` in place of the finished app, and give it the `auth` of `src/client/auth.ts` wherever the app was used:

```ts
// src/client/startPhone.ts
import { Layer } from "effect";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { startNative } from "@shivaedev/native/client/startNative.ts";
import { app } from "#client/app.ts";
import { nativeApp } from "#nativeApp.ts";

export function startPhone() {
	return Layer.unwrap(startNative(nativeApp, ({ credential }) => openApp(app(makeAuth({ credential })))));
}
```

`src/client/main.ts` chooses between the two:

```ts
import { Effect, Layer } from "effect";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { openWithRetry } from "@shivaedev/client/ui/openWithRetry.ts";
import { app } from "#client/app.ts";
import { auth } from "#client/auth.ts";
import "#client/main.css";

const start = Effect.gen(function* () {
	if (import.meta.env.MODE === "native") {
		const { startPhone } = yield* Effect.promise(() => import("#client/startPhone.ts"));
		return yield* openWithRetry(startPhone());
	}
	return yield* Layer.launch(openApp(app(auth)));
});

Effect.runFork(start);
```

- **Keep the `import()` inside the condition.** Otherwise the website ships the phone's code too.
- **`openWithRetry` keeps the app running.** When the phone's storage does not answer, the person gets a button to try again.

An app that is still drawn with React follows [Native on React](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/react.md) in place of this section.

## Connect the host

The app's page comes from the phone and not from your host, so the host has to admit it. `nativeOrigins` lets it sign in:

```ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { nativeOrigins } from "@shivaedev/native/nativeOrigins.ts";
import { nativeApp } from "#nativeApp.ts";

export const AppAuth = defineAuth({ nativeOrigins: nativeOrigins(nativeApp), options: {} });
```

`nativeRoutes` serves the files by which the phones know that app and site belong together, and newer pages for [the `updates` part](#update-the-page-without-a-store-release):

```ts
import { nativeRoutes } from "@shivaedev/native/server/nativeRoutes.ts";

return { routes: Layer.mergeAll(mounted.routes, nativeRoutes(nativeApp)), sessions } satisfies WebOptions;
```

**Serve nothing at `app.` before your host,** here `app.notes.example.com`. The page has that address on the phone, and Android answers every request to it from the app.

## What your screens have to do

- **An iPhone has no back button.** Every page below the first needs a way back on the screen.
- **The landing page never shows.** A signed-out person starts on `/sign-in`, so give the page that explains the app a path of its own as well, such as `/about`.
- **Give `<body>` a background color**, because the area behind the bars takes it. The status bar's text is light while `<html>` has the class `dark`.
- **Pad what you fix to an edge** with `--safe-top`, `--safe-right`, `--safe-bottom` or `--safe-left`. In a browser on a computer they are 0.
- **Stick a header to `top-(--safe-top)`**, not to `top-0`, or it slides under the clock as soon as somebody scrolls. Inside a dialog or a list that scrolls by itself, `top-0` is right.
- **A screen that fills the phone in a color of its own**, such as a celebration, is `fixed inset-0` with a `z-index` of at least 20. Below that, the area behind the clock keeps the page's background.
- **Build a link that leaves the app**, such as an invite, with `hostOrigin()` from `@shivaedev/client/hostOrigin.ts`. The page's own address means nothing outside the phone.
- **Leave out what only a browser needs**, such as a button that gets the app, while `installedPage()` from the same file is `true`.

## Run it on a phone

`sync` adds the packages the app lacks, builds the page and writes `android/` and `ios/`, which git ignores. Open them in Android Studio or Xcode and run the app. Run `sync` again after a change to the page, the declaration or a plugin.

**Never edit the projects**, because the next `sync` puts them back, and never run Capacitor's own `cap`. Native code of your own goes into [a plugin](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/own-plugins.md).

**This app talks to your real site.** To develop against your computer, name the port of your host, not of Vite:

```sh
pnpm shivaedev-native sync --host http://localhost:3000
adb reverse tcp:3000 tcp:3000
```

An Android device needs the second line after each start; the iPhone simulator does not. `sync` without `--host` goes back to the real site.

## Choose optional parts

Five parts each bring a plugin of the phone. An app ships only those it names:

| Part           | What people get                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `haptics`      | A light tap when something is done, and a vibration for a timer that ends                                                         |
| `push`         | [Notifications](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md), with buttons              |
| `storeUpdates` | An offer when the store has a newer version                                                                                       |
| `tabBar`       | [The phone's own tab bar](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/tab-bar.md) in place of the page's |
| `updates`      | [A fix the hour you deploy it](#update-the-page-without-a-store-release), without a store release                                 |

1. Name it in the declaration: `parts: { haptics: true, storeUpdates: true }`.
2. Run `sync`, which adds the plugin to your `package.json` too.
3. Hand it to `startNative` in `startPhone.ts`, the only file that imports it:

```ts
import { haptics } from "@shivaedev/native/client/parts/haptics.ts";
import { storeUpdates } from "@shivaedev/native/client/parts/storeUpdates.ts";

startNative(nativeApp, render, { haptics, storeUpdates });
```

To remove a part, take it out of both files, `pnpm remove` its plugin and run `sync`.

Screens never import a part. They use what is below, and it may stand on every page: without the part, and on the web, it does nothing or what the browser can.

### Tap and vibrate

An update runs `LightTap`, or `Vibrate`, which is long enough to be felt in a pocket:

```ts
import { LightTap } from "@shivaedev/native/client/ui/LightTap.ts";
import { Vibrate } from "@shivaedev/native/client/ui/Vibrate.ts";

Logged: ($) => $.evolve({ resting: true }).run(LightTap.make()),
Rested: ($) => $.evolve({ resting: false }).run(Vibrate.make()),
```

For a tap with every notice that says something worked, the component around your pages has `subscriptions: () => [atSuccess(() => Message.Worked())]`, with `atSuccess` from `@shivaedev/client/ui/atSuccess.ts`, and `Worked: ($) => $.run(LightTap.make())` among its updates.

### Keep the screen on

The screen stays on for as long as `KeepScreenOn` is on the page. It needs no part:

```ts
import { KeepScreenOn } from "@shivaedev/native/client/ui/KeepScreenOn.ts";

view: (h, { running }) => h.main(running && KeepScreenOn(h), Timer(h, {})),
```

### Use the camera and the microphone

A page that scans a barcode or listens to somebody needs the phone's permission. Say why in the declaration, and run `sync`. An iPhone shows the sentence when it asks:

```ts
asks: {
	camera: "Notes scans a barcode into a note.",
	microphone: "Notes records a voice note.",
},
```

**An app that was installed before then cannot open the camera** until the person updates it from the store.

### Share a link

`share` opens the phone's own share sheet, and the browser's on the web. It needs no part. Not every browser has one, so show the button only while `canShare()` is `true`:

```ts
import { canShare, share } from "@shivaedev/native/client/share.ts";

canShare() && Button(h, "Invite a friend", { runs: send(share, { text: "Join my notes", url }) }),
```

### Send notifications

[Notifications](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md) has the setup at Google and Apple, the buttons and the pages on which people choose.

### Update the page without a store release

An installed app takes a newer page from your host and uses it at the next start, or when the person presses Restart in the notice. Only the page changes this way; native code and plugins still need the store.

**When a change needs something native that older builds lack, raise `minimumBuild` in the same commit.** Otherwise the new page breaks on every phone that takes it. [Page updates](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/page-updates.md) has the setup, rolling back and what to do when the key is lost.

**The restart loses what somebody typed outside of a form** of [`form`](https://github.com/ShivaeDev/platform/tree/main/packages/form#what-stays-on-the-device), so use one wherever a person types something to save.

## Put widgets on the home screen

You draw them in Kotlin and Swift. [Widgets](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/widgets.md) has the steps.

## Release to testers

From a checkout with everything in a commit, on a Mac or, for Android, also [on Linux](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/releasing.md#release-android-from-linux):

```sh
pnpm shivaedev-native release android --build 8 --version 1.2.0
```

`--version` is what people see. `--build` has to be higher than every build the store has. The command first lists everything that is missing, then builds, signs and uploads to Google Play's internal testing or to TestFlight. It never releases to the public; you do that in the store.

[Releasing](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/releasing.md) has the accounts and keys you need once, the first release for each store, and what to do when a release fails.

## Test it

Stories run your real app on `installedPhone` from [`@shivaedev/test-kits`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md), which fakes only the phone's plugins. How the app looks, whether a password manager offers the login and what the system does with a notification show only on a real phone, so look at the app on one before you release it.

## What your computer needs

JDK 21 and the Android SDK, or Xcode 27 on a Mac. Do not add Capacitor yourself, because the projects fit one version of it: `pnpm shivaedev-native sync` adds everything that is missing to `package.json` and `pnpm-workspace.yaml`. Commit both.
