# @shivaedev/native

One declaration of the phone app that wraps your web application, and everything made from it: the Android and iOS projects, the start of the page on the phone, the origins it calls from, and the files that let both systems connect it to your site.

## Why you want this

A phone app that shows your web application is a separate client with its own identity, written down in two native projects, in your auth and on your site. Every copy has to agree, each Capacitor upgrade is a merge by hand into both projects, and nothing complains when one is wrong, because the phone just ignores it. Write the facts once:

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

One command turns them into the `android/` and `ios/` projects, which are generated like any other output and never edited or committed:

```sh
pnpm shivaedev-native sync
```

One call starts your application on the phone, where it stays signed in, opens its links and answers the back gesture:

```tsx
startNative(nativeApp, ({ credential }) => startApp(container, makeAuth({ baseUrl: nativeApp.origin, credential })));
```

And one command brings a signed build to your testers on Google Play or TestFlight:

```sh
pnpm shivaedev-native release ios --build 8 --version 1.2.0
```

## Using it

### What the package does and does not do

The package holds the declaration, generates the native projects from it, starts the application's client on the phone and gives the application's host its side. The application keeps its screens, its auth client and the words of a failed start. Its `release` command signs the app with your keys and uploads it to testers, but the package makes no key and no store account, and a release to the public stays a step you take in the store.

### Declare the app

Write the declaration in `src/nativeApp.ts` and export it as `nativeApp`. It is plain data and the module imports only `effect`, so browser code, server code and build scripts can all read it.

- `id` is the Android application id and the iOS bundle id. Both stores have to accept it, so it is names of letters and digits joined by dots, without `-` or `_`. Android makes a Java package of it, so no name in it is a word of the Java language, such as `native` or `new`. A store never lets you change it.
- `name` is what the phone writes under the icon.
- `origin` is the host the app talks to: an `https` origin in lower case with nothing after the host but a port, if it is not 443.
- `background` is the color of the launch screen, of the icon behind the mark and of the app until the page draws. The status bar's text is light or dark to suit it. From then on the page's own background counts, so a bright launch screen and a dark page go together.
- `icon` and `mark` are PNG files of 1024x1024 pixels, as paths from the application's folder. The icon is the iOS icon and has no alpha channel, because the App Store refuses one. The mark is the artwork alone on a transparent ground, inside a centered circle 60% as wide as the picture: Android crops it to the launcher's shape, and both launch screens show it.
- `collects` names the data the app collects, in the words of Apple's privacy manifest, such as `EmailAddress`. The manifest says that each is linked to the person, serves the app itself and is not used for tracking.
- `appScheme: true` is optional and lets links that start with the app's id in lower case open it, such as `com.example.notes://signed-in`, which brings a sign-in back from the system browser. Android's debug build has an id of its own and answers to `com.example.notes.debug`.
- `association` is optional and connects the installed app to the site, as described below.
- `ios` is optional and names what the app's [own native plugins](#bring-native-plugins-of-your-own) need on iOS: `purposes` the sentence of each question iOS asks the person, by Apple's name such as `NSCameraUsageDescription`, and `entitlements` each entitlement by its name, such as `com.apple.developer.healthkit`, with `true`, `false`, a text or a list of texts as its value.
- `parts` is optional and names the [optional parts](#choose-optional-parts) the app ships: `haptics: true`, `push` with its channel and buttons, `storeUpdates: true`, `tabBar` with its colors and `updates` with its key.

`defineNativeApp` throws when a value is wrong or a key is unknown, so a mistake stops the program that imports the file. The message says what was expected and where, such as `at ["association"]["links"][1]`, and lists every problem at once. `NativeApp` from `@shivaedev/native/NativeApp.ts` is the declaration's type.

### Start the app on the phone

Write the phone's entry beside the web's, in `src/client/startPhone.tsx`:

```tsx
import { startNative } from "@shivaedev/native/client/startNative.ts";
import { makeAuth } from "#client/adapters/auth.ts";
import { startApp } from "#client/startApp.tsx";
import { nativeApp } from "#nativeApp.ts";

export function startPhone(container: Element) {
	return startNative(nativeApp, ({ credential }) => startApp(container, makeAuth({ baseUrl: nativeApp.origin, credential })));
}
```

`startNative(app, render)` is an Effect. It connects the page to the phone, names the host the page talks to, reads the stored login and then calls `render`, whose result it returns. Whatever it connects lasts until its scope closes. `startPhone` leaves that scope to its caller: the page below keeps it open for good, and a story closes it to end the app. When the App plugin or the secure storage refuses a call or stays silent for 10 seconds, or the page runs outside the installed app, it fails with `NativeStartFailed` before anything is rendered, and its `message` says which part failed. A failed start leaves nothing connected, so the same call may be made again, for example from a Retry button.

`render` gets `credential`, a Layer of identity's `SessionCredential` over the phone's secure storage. Give it to the auth client the way [identity describes](https://github.com/ShivaeDev/platform/blob/main/packages/identity/README.md#bundled-native-clients), and leave it out on the web:

```ts
const client = createAuthClient({ baseURL: baseUrl, plugins: credential === undefined ? [] : [sessionCredentialPlugin(credential)] });
```

`sync` builds the page with Vite's mode `native`, so the web's entry, `src/client/main.tsx`, chooses by the mode. Starting on the phone takes time, so this entry runs with `Effect.runPromise`; `Effect.runSync` would stop at the first wait:

```tsx
function showStartFailed(container: Element) {
	const message = document.createElement("p");
	message.textContent = "Notes could not start. Close it and open it again.";
	message.style.padding = "calc(var(--safe-top) + 1rem) 1rem";
	container.replaceChildren(message);
}

if (import.meta.env.MODE === "native") {
	const { startPhone } = yield* Effect.promise(() => import("#client/startPhone.tsx"));
	return yield* startPhone(container).pipe(
		Effect.catchTag("NativeStartFailed", () => Effect.sync(() => showStartFailed(container))),
		Effect.andThen(Effect.never),
		Effect.scoped,
	);
}
startApp(container, makeAuth({ baseUrl: window.location.origin }));
```

The message of a failed start is the application's own, and nothing else is on the screen, so its padding has to keep it out from under the status bar. `Effect.never` keeps the app running inside the scope that `Effect.scoped` opens.

TypeScript knows `import.meta.env` once `compilerOptions` in `tsconfig.json` names Vite's types: `"types": ["node", "react", "react-dom", "vite/client"]`.

Keep the `import()` inside the condition. Vite then leaves the phone's entry, Capacitor and its plugins out of the web build.

Load the [safe areas](#what-the-app-does-on-the-phone) in the stylesheet that both builds share, such as `src/client/app.css`, because the screens they share use them:

```css
@import "@shivaedev/native/safe-area.css";
```

An application that sends [browser traces](https://github.com/ShivaeDev/platform/tree/main/packages/react#browser-traces) adds its `browserTracing` layer in `startApp`, before the first render. `startNative` has named the host by the time it calls `render`, so the same line sends the web's traces to the page's origin and the phone's to the host. At the top of a module it may run before the host has a name.

### What the app does on the phone

- **Login.** The login is kept in the Keychain on iOS and behind the Keystore on Android, apart from the browser's, under the app's id and the host's origin. It does not leave the device. Signing out removes it, and so do the first session check after the host ended the session and deleting the app. An iPhone's Keychain outlives the app, so on iOS the first start of an installation clears what it finds there. An app that already stored a login under the same key, `<id>.session:<origin>`, before it used `startNative` therefore asks for one new sign-in on iOS. When Android refuses to read the login for three seconds, as it does when it can no longer decrypt it, the app gives it up and starts signed out. A phone that is only busy has answered by then and keeps it. A locked iPhone reads it as missing: the app starts signed out, keeps the login and is signed in again when the person comes back. Live queries and the errors the page reports always carry the login of the moment.
- **Coming back.** When the person returns to the app, the session check and every live query run again, as they do when a browser tab becomes visible.
- **Signed out.** The app opens on `/sign-in` where the web shows its landing page: at `/`, a signed-out person never sees a route with `staticData: { marketing: true }`. Other marketing pages stay open, so give the page that explains the app a path of its own, such as `/about`, and link to it from sign-in. What such a page says only to a browser, such as a button that gets the app, it leaves out while `installedPage()` from `@shivaedev/react/client/hostOrigin.ts` is `true`. It may render the same component as the landing page, and all three routes may stand in one client module.
- **Links.** A link opens its page when it is one of `association.links` on `origin`, or has the app's own scheme and `appScheme` is set: `com.example.notes://settings?tab=2` opens `/settings?tab=2`. This holds for the link that starts the app and for one that arrives while it runs, which adds a page to go back from. After a reload of the page the person stays where they were. Any other link opens nothing. A signed-out person who follows a link to a page behind sign-in lands on it after signing in.
- **Back.** Android's back gesture closes an open dialog, then goes to the page before, and from the first page sends the app to the background. This holds also on the page that a link opened while the app ran, although Android's WebView counts no page that the app left without a tap and would leave the app there. A dialog is a `<dialog>`, or an element with the role `dialog` or `alertdialog` that closes on Escape, as the usual component libraries write it. One that is closed may stay in the page if `display`, `visibility` or `opacity: 0` hides it, or if it or an element around it is `inert`. Write `inert` on a closed drawer that is only moved off the screen, because its position says nothing. `aria-hidden` does not count as closed, because some libraries put it on an open dialog while a menu inside it is open. A dialog on the screen that ignores Escape holds back for as long as it is there, so use that only where the person must choose. An iPhone has no back button, and its swipe from the edge of the screen does nothing here, so every page below the first needs a way back on the screen.
- **System bars.** Their text is light while the `<html>` element has the class `dark`, and dark otherwise, so an app that is always dark writes `<html class="dark">`. The area behind the bars and the keyboard has the page's background, that of `<html>` or else of `<body>`, and follows it when the theme changes while the app runs. Give one of the two a background color, because a page without one is surrounded by the launch screen's. On Android the launch screen stays until the page has said its color, for three seconds at most.
- **Safe areas.** `@shivaedev/native/safe-area.css` defines `--safe-top`, `--safe-right`, `--safe-bottom` and `--safe-left`, the room that the notch, the bars and the home indicator need. Use them in the padding of what touches an edge. A browser without the file does not know the names and drops the whole rule that uses them, so the web build loads it too. There they are what the browser reports: 0 on a computer, and more on a phone turned on its side. `--safe-bar-bottom` is the room below the content of a screen with the [phone's tab bar](#draw-the-phones-tab-bar): the larger of `--safe-bottom` and the bar.

Build a link that leaves the app, such as an invite, with [`hostOrigin()`](https://github.com/ShivaeDev/platform/tree/main/packages/react#name-the-host-of-a-native-shell), because the page's own address means nothing outside the phone.

An application tests all of this in its own stories with `fakePhone` from [`@shivaedev/test-kits`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#phones), which fakes only the phone's plugins. What a real phone does with the calls is not covered there: look at the app on one before you release it.

### Choose optional parts

What `startNative` does by itself is what every phone app needs. Five more parts each bring a Capacitor plugin, so an app names the ones it wants and ships nothing of the others: no code in the page, no plugin in the projects and no permission.

| Part           | What it does                                                                          | Plugin                               | Permission it brings                                                                                        |
| -------------- | ------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `haptics`      | A light tap on an action                                                              | `@capacitor/haptics`                 | Android's `VIBRATE`                                                                                         |
| `push`         | [Shows notifications](#send-notifications) that only the phone can read, with buttons | `@capacitor/push-notifications`      | Notifications, when the app asks for them. On Android also the three that Firebase's library needs          |
| `storeUpdates` | Offers the newer version that the app's store holds                                   | `@capawesome/capacitor-app-update`   | None                                                                                                        |
| `tabBar`       | The phone's own tab bar in place of the page's tabs                                   | `@capgo/capacitor-native-navigation` | None                                                                                                        |
| `updates`      | [Takes a newer page from the host](#update-the-page-without-a-store-release)          | `@capgo/capacitor-updater`           | On Android, the four of [WorkManager](#update-the-page-without-a-store-release), which its downloads run in |

Adding a part takes three steps. Name it in the declaration:

```ts
export const nativeApp = defineNativeApp({
	// the keys above
	parts: { haptics: true, storeUpdates: true },
});
```

Run `pnpm shivaedev-native sync`, which prints the `pnpm add` command for a plugin that is missing. Run that command, then `sync` again. Last, hand the parts to `startNative` in `src/client/startPhone.tsx`, the only file that imports them:

```tsx
import { haptics } from "@shivaedev/native/client/parts/haptics.ts";
import { storeUpdates } from "@shivaedev/native/client/parts/storeUpdates.ts";

startNative(nativeApp, render, { haptics, storeUpdates });
```

The type of `nativeApp` knows its parts, so a call with the parts written directly in it, as above, compiles only with exactly the parts that the declaration names. TypeScript does not notice a part too many in an object that comes from a variable. Do not annotate the constant as `NativeApp`, because that type has forgotten which they are.

To remove a part, take it out of both files, run `pnpm remove` with its plugin, then `sync`. While the plugin is still in `package.json`, `sync` refuses to run, because Capacitor would link it anyway.

A part never holds up or fails the start. When its plugin refuses a call or stays silent, the app runs as if it did not have the part.

Screens never import a part. They use the modules below and [`pageUpdate.ts`](#show-what-the-host-offers), which hold no plugin. On the web and in an app without the part they do nothing, and `TabBar` shows the page's own tabs, so the same screen works everywhere without a condition.

#### Give a light tap

```tsx
import { lightTap } from "@shivaedev/native/client/lightTap.ts";

function save() {
	saveNote.dispatch(draft);
	lightTap();
}
```

`lightTap()` returns at once and never throws, also when the phone's haptics do not answer.

#### Offer the store's update

`storeUpdate` is an atom that says what the store offers, and `updateFromStore` an action that takes the next step. The wording and the markup are yours:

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

| `status`      | What it means                                                                                | What `updateFromStore` does                            |
| ------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `none`        | The store has nothing newer or did not answer                                                | Nothing                                                |
| `available`   | The store has a newer version. `inApp` says whether it can download while the app stays open | With `inApp` starts the download, else opens the store |
| `downloading` | The download runs. `progress` goes from 0 to 1, and is missing until the store says it       | Nothing                                                |
| `ready`       | The new version is on the phone                                                              | Restarts the app into it                               |

The app asks the store when it starts, each time the person returns to it, and before a download. When a step fails, or the store does not answer a question within ten seconds, `updateFromStore` fails with `StoreUpdateFailed` and the offer stays.

The two stores differ:

- **Android** updates inside the app. Google Play asks the person first, and declining leaves the offer as it was. A download goes on when the phone ends the app, and the next start finds it. Play does not report its progress to the new run, so that one stays `downloading` without `progress` until the person comes back to the app after the download has finished. For an update that Play does not download inside the app, `inApp` is `false` and the action opens the app's page in Play. Play refuses to answer an app it did not install, so a debug build offers nothing.
- **iOS** can only open the app's page in the App Store, where the person updates, so `inApp` is always `false` and neither `downloading` nor `ready` occurs. The app itself asks Apple's public lookup at each start and return, and once more to open the page. It sends only the app's `id`, with the time of the question when it looks for a newer version. Apple answers for its United States store, so an app that is not sold there offers nothing. Only the version numbers are compared: an older build from Xcode or TestFlight offers the App Store's page too, and so does a phone whose iOS is too old for the new version.

#### Draw the phone's tab bar

Xcode 27.0 cannot compile this part's plugin, which uses types that came with the iOS 27.1 SDK. Build the app with Xcode 27.1 or later.

The declaration names the bar's colors for both themes of the page, all three of them, because Android draws a white bar without them:

```ts
parts: {
	tabBar: {
		dark: { background: "#161b22", inactive: "#8b949e", tint: "#4ade80" },
		light: { background: "#ffffff", inactive: "#57606a", tint: "#15803d" },
	},
},
```

Each theme may also name `badge`, the color of a badge, and `badgeText`, the color of the number in it. Without them badges are red (`#ff3b30`) with white numbers on both systems.

`TabBar` stands around the tabs the page already has:

```tsx
import { Link, useNavigate } from "@tanstack/react-router";
import { TabBar } from "@shivaedev/native/client/TabBar.ts";
import { NotesIcon, TagsIcon } from "#client/icons.tsx";

const PATHS = { notes: "/", tags: "/tags" } as const;

export function AppTabs({ selected, unread }: { readonly selected: keyof typeof PATHS; readonly unread: number }) {
	const navigate = useNavigate();
	return (
		<TabBar
			onSelect={(id) => void navigate({ to: PATHS[id] })}
			selected={selected}
			tabs={[
				{ badge: unread, icon: <NotesIcon />, id: "notes", title: "Notes" },
				{ icon: <TagsIcon />, id: "tags", title: "Tags" },
			]}
		>
			<nav>
				<Link to={PATHS.notes}>Notes</Link>
				<Link to={PATHS.tags}>Tags</Link>
			</nav>
		</TabBar>
	);
}
```

In an installed app with the part, the phone draws the tabs and the page renders none. Everywhere else `TabBar` renders what stands inside it and nothing more.

- **The route decides.** `selected` comes from the open route, so links, back and code all move the bar. Where a screen takes longer than half a second to load, read it from the router's location, which changes before the screen does. A tap calls `onSelect`, which navigates. When `selected` has not followed half a second later, because the app refused to leave unsaved text for example, the bar goes back to it. A tap on the selected tab calls `onSelect` too, so from a screen below the tab, such as one note under Notes, it leads back to the tab's own. Navigate there with the router, as for any tab: to the address that is already open it adds no page to the history, while `history.push` would. Android hears of that tap through the generated project: run `sync` after an update of this package; until then it calls nothing there.
- **Where it shows.** Render one `TabBar` on each screen that belongs to a tab, or in their layout, and none on a screen without a bar. Going from one screen with a bar to the next leaves it standing. While two are in the page, as when one screen slides in over another, the bar is that of the screen that came last. The bar lies above the page, so it hides while a dialog is open, by the same rule as [back](#what-the-app-does-on-the-phone), and on Android while the keyboard is open, which would lift it. An iPhone lays the keyboard over the bar.
- **Room.** Put `padding-bottom: var(--safe-bar-bottom)` on the content. It follows the bar, and stays while a dialog hides the bar, so the page behind does not move. A dialog itself uses `--safe-bottom`, which never includes the bar. From iOS 26 on the system adds its bar to what `env(safe-area-inset-bottom)` says, so read the two names and not `env()`. The app's window tells the two apart, through the generated iOS project: run `sync` after an update of this package. One movement is left there: when the phone turns for the first time while a dialog is open, the page has the room of the other side's bar until the dialog closes, which is about 5 points too much.
- **Screens that fit the window.** The bar takes about a fifth of the height of an Android phone on its side, and a sixth of an iPhone's. A screen with `height: 100dvh` has too little room there, and what does not fit runs through the padding and under the bar. Give such a screen `min-height: 100dvh` and `box-sizing: border-box` instead, so it grows and scrolls, or keep the height and let one part inside it scroll, with `min-height: 0` and `overflow-y: auto`.
- **Theme.** The bar takes the colors that the declaration names for the page's theme, which is dark while `<html>` has the class `dark`, as for the [system bars](#what-the-app-does-on-the-phone), and follows a change of it at once. From iOS 26 on the system draws the glass and the tabs other than the selected one light or dark by itself; the generated iOS project gives them the page's theme instead of the phone's, and the page's `prefers-color-scheme` still tells the phone's, so an app that follows the phone keeps following it. Run `sync` after an update of this package; until then the glass keeps the phone's theme.
- **Icons.** `icon` renders an `<svg>`, which the phone draws in the bar's colors. Both systems draw `path`, `line`, `polyline`, `polygon`, `circle` and `rect`, and read `fill`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin` and `opacity` as attributes. They skip every other element, transforms and CSS.
- **Badges.** `badge` is a number, or `true` for a mark without one. `0` and `false` draw none. A mark is a small dot in the `badge` color beside the icon, as long as no tab shows a number. The plugin has one pair of colors for all badges of a bar, so beside a number a mark is an empty badge of the number's size, which covers a corner of the icon. Use numbers or marks in one bar, not both, where that matters.
- **The bar moves after the page.** The page asks the phone for each change, so the bar follows a moment later. Android takes the bar away at once, before a dialog or the next screen is drawn over it. An iPhone lets it fade out over what comes next for 0.1 to 0.2 seconds, because iOS 26 would move the page if it went at once. When a menu leads to a screen that is still loading, the bar of the old screen returns as soon as the menu is gone. Close the menu after the navigation, `await navigate({ to })`, and the new screen's bar is the first to show.
- **Failures.** The page shows its own tabs until the phone has answered for the first time. When the bar refuses a call, or does not answer one for five seconds, they come back and the app stays usable; the bar is tried again when the person returns to the app.

The bar looks like the phone's, not like the page's. The columns for Android and for iOS 26 and later were looked at on an emulator with Android 16 and a simulator with iOS 27. The one for iOS before 26, and what a screen reader says, come from the source of the plugin:

|               | Android                                          | iOS before 26                                      | iOS 26 and later                               |
| ------------- | ------------------------------------------------ | -------------------------------------------------- | ---------------------------------------------- |
| Form          | A capsule that floats over the page              | The same, translucent                              | The system's own tab bar                       |
| Colors        | All                                              | All, the background only as a shade                | `tint`, those of the badges and the theme      |
| Screen reader | Reads the title and which is selected, as no tab | Reads the title and which is selected, as a button | Whatever the system says about its own tab bar |
| Badge         | Not read aloud                                   | Not read aloud                                     | Whatever the system says about its own tab bar |

Say what a badge stands for on the screen as well, so a person who hears the app learns it too.

#### Send notifications

The `push` part is the phone's side of [`@shivaedev/push`](https://github.com/ShivaeDev/platform/tree/main/packages/push#readme), which sends from your host. Google and Apple carry only sealed text: the phone opens it with a key that it made itself and that leaves the phone only in the registration your host gets. Follow the setup below before the first `sync`.

```ts
export const nativeApp = defineNativeApp({
	// the keys above
	parts: {
		push: {
			actions: {
				usual: [
					{ id: "log", title: "Log it" },
					{ id: "other", opens: true, title: "Something else" },
				],
			},
			channel: "Reminders",
		},
	},
});
```

`channel` is the name under which Android lists the app's notifications in its settings. `actions` is optional and names sets of one to three buttons, because Android draws no more. A message picks a set by its name. A button answers your host in the background, and one with `opens: true` opens the message's route in the app instead. The phones know the buttons from the declaration, so a new or changed one needs a release to the stores.

Hand `push` from `@shivaedev/native/client/parts/push.ts` to `startNative` like every other part. The app never asks the person by itself. Your screen does, at the moment when a notification makes sense to them:

```tsx
import { useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import { askForPush, pushPermission } from "@shivaedev/native/client/pushPermission.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";

export function Reminders() {
	const permission = useAtomValue(pushPermission);
	const ask = useAction(askForPush);
	if (permission.status === "denied") {
		return <p>Turn on notifications for Notes in your phone's settings.</p>;
	}
	if (permission.status !== "off") {
		return null;
	}
	return (
		<>
			<button onClick={() => ask.dispatch()} type="button">
				Remind me
			</button>
			<p role="status">{Option.isSome(ask.cause) ? "That did not work. Try again later." : ""}</p>
		</>
	);
}
```

`pushPermission` is `unavailable` on the web, in an app without the part and until the phone has answered, `off` before the app has asked, `denied` after the person said no or turned notifications off (Android 13 and later report `off` when they turn them off in the settings), and `on` with the `registration` of this phone. Send that registration to your host as the signed-in person after each sign-in, and whenever it is another one. Later starts bring it again without a question, and so does the phone when it changes its address or the person comes back to the app. When somebody signs out, have the host forget the phone's `token`. `askForPush` gives the registration, `"denied"` or `"unavailable"`, and fails with `PushFailed` when the phone gets no address, for example without a connection.

A tap opens the message's `route` the way a link opens the app, also when the app was closed. The phone shows notifications while the app is open too. A button in the background answers `/push/answer` on the declared `origin` without loading the page:

| Your host answers | What the notification does                                     |
| ----------------- | -------------------------------------------------------------- |
| 200 with a text   | Shows that text instead, without a sound and without buttons   |
| 204 or 410        | Goes away                                                      |
| Anything else     | Stays as it was, with its buttons, so the person can try again |

A message with the `collapseId` of an earlier one takes its place. A phone that cannot open a message shows the placeholder of your host.

##### Set push up once

`@shivaedev/push` lists what the host needs for [both providers](https://github.com/ShivaeDev/platform/tree/main/packages/push#once-per-app-configure-the-providers). These steps make all of it and put each value in its place.

For Android:

1. Create a project in the [Firebase console](https://console.firebase.google.com). Analytics can stay off.
2. Under **Project settings > Your apps**, add two Android apps: one with the package name of your `id`, such as `com.example.notes`, and one with `.debug` behind it, `com.example.notes.debug`, which is the id of every debug build. Skip the steps that change Gradle files.
3. Download `google-services.json`, which then names both apps. Keep it outside the repository beside your other keys, and set the variable `GOOGLE_SERVICES_FILE` to its path wherever you run `sync` or `release` for Android. `sync` refuses without it and copies it into the generated project, which git ignores.
4. Under **Project settings > Service accounts**, choose **Generate new private key**. The content of that JSON file is the host's variable `FCM_SERVICE_ACCOUNT`. It is a secret, and another file than `google-services.json`.

For the iPhone, in [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources):

1. Under **Identifiers**, tick **Push Notifications** on the App ID of your `id`.
2. Register a second App ID with `.push` behind your `id`, such as `com.example.notes.push`. It belongs to the extension that opens the messages and needs no capability.
3. Under **Keys**, make a key with **Apple Push Notifications service (APNs)** for both the sandbox and the production environment. Download the `.p8` file, which Apple offers once. This is another key than the one for App Store Connect that `release` uses.
4. Set the host's variables: `APNS_KEY` to the content of that file, `APNS_KEY_ID` to its Key ID, `APNS_TEAM_ID` to your team id and `APNS_TOPIC` to your `id`.

A build from Xcode in the Debug configuration registers with Apple's sandbox and every release with production, and the registration tells your host which of the two it is.

The part writes the entitlements `aps-environment` and `keychain-access-groups` itself, so the declaration refuses them under `ios.entitlements`. `release` looks into the signed file and uploads nothing when the extension, its version, an entitlement, the app's messaging service or its Firebase app is not what the declaration asks for.

### Generate the projects

Run `shivaedev-native sync` in the application's folder after a change to the declaration, the page or the installed plugins, or `shivaedev-native sync android` or `ios` for one of them. It builds the page with `vite build --mode native` into `dist-native/`, writes `capacitor.config.json`, `android/` and `ios/`, and has Capacitor link the page and the native plugins into both. Then Android Studio, Gradle or Xcode build them as they build any other Capacitor project. The app runs on iOS 16.4 and later, because the WebView of an older iPhone cannot parse what Vite writes for its default target or the regular expressions in `effect`, and on Android 8 and later with the WebView that Play keeps up to date. The page's `index.html` has to say `viewport-fit=cover`, because without it the phone reports no safe areas to the page. The phone's page never zooms: `sync` and `updates build` give its viewport a scale that is always 1 in place of what `index.html` says, because an iPhone would zoom into each field whose text is smaller than 16 pixels and stay there. The website keeps the viewport of `index.html` and the browser's zoom.

The projects hold what the declaration asks for and nothing else: an app without optional keys asks Android for `INTERNET` alone, and opens no links. Android is told to leave the app's data out of cloud backups and out of the transfer to another Android phone. A file input with `capture` opens the camera on Android, which needs no permission there. A key you remove takes its entries with it on the next run. A run that changes nothing writes nothing, so Gradle and Xcode build only what changed.

Change the declaration, not the projects: a run puts back every generated file that was edited. Never run `cap` yourself: `sync` keeps the two projects apart, while `cap` would copy the page of one, such as a development build's, into the other. Native code of your own goes into a [plugin of your own](#bring-native-plugins-of-your-own). Firebase is in the Android project only when the declaration has the [`push` part](#send-notifications), and only for messages.

`sync` adds what it generates to `.gitignore` when git does not ignore it yet. It checks everything before it writes, and refuses to touch:

- an `android/`, `ios/`, `dist-native/` or `capacitor.config.json` it did not generate, and a `capacitor.config.ts` or `.js`, which Capacitor would read instead. Move or delete them to start generating.
- a link in the projects, `dist-native/` or `capacitor.config.json` that it or Capacitor would write or delete through, because that would reach what the link points to. Your `.gitignore` may be a link, and the file it points to gets the lines.
- a plugin with a link that leads nowhere or back to itself, which stops Capacitor halfway.
- an application whose `package.json` lists the plugin of a part the declaration does not name.
- a Capacitor version whose project template has another list of files, or differs in a file that `sync` edits, replaces or leaves out. The message names the version and each file.

### Bring native plugins of your own

Native code of your own goes into a local Capacitor plugin, a package with its own Android manifest and Swift package that the application lists in its `package.json`; Capacitor links it as it links every Capacitor plugin the application lists. Such a plugin can read health data, capture a barcode with the camera or record from the microphone for the page.

Capacitor finds the plugin's Swift package by the plugin's npm name: without the `@`, with each part capitalized and nothing between them, so `@notes/health` and `notes-health` both become `NotesHealth`. The app's generated Swift package asks for a package and a library product of that name, so give both in the plugin's `Package.swift`, as `NotesHealth` in the example below.

On Android the plugin's own manifest carries its permissions, activities with their intent filters, an `activity-alias`, `<queries>`, services, receivers and providers, so the declaration has nothing for Android. Gradle merges that manifest into the app's, and `release` accepts the permissions it names. Android creates every provider of an app each time it starts the app's process, with or without an activity, so a provider is where a plugin runs code at launch there.

On iOS the generated `Info.plist` and `App.entitlements` belong to `sync`, so the declaration names the purpose strings and entitlements that the plugins need there:

```ts
export const nativeApp = defineNativeApp({
	// the keys above
	ios: {
		entitlements: {
			"com.apple.developer.healthkit": true,
			"com.apple.developer.healthkit.access": [],
			"com.apple.developer.healthkit.background-delivery": true,
		},
		purposes: {
			"NSCameraUsageDescription": "Notes scans a barcode into a note.",
			"NSHealthShareUsageDescription": "Notes shows your steps beside your notes of the day.",
			"NSHealthUpdateUsageDescription": "Notes saves the walks you note down.",
			"NSMicrophoneUsageDescription": "Notes records a voice note.",
		},
	},
});
```

`sync` writes each purpose string into `Info.plist` and each entitlement into `App.entitlements`, and takes them out again once they leave the declaration. A name that is not a purpose string, such as `NSCameraUsage`, an entitlement that `association` already writes, and a key it does not know stop the program and name their place, such as `at ["ios"]["purposes"]["NSCameraUsage"]`. `release` accepts exactly the purpose strings that the declaration names, and refuses a signed app that asks for another, or that lacks a declared entitlement or holds another value for it. Declare each entitlement with the value that the App Store's signature holds. Apple signs an entitlement only for an app id that has its capability, such as HealthKit, in your developer account.

#### Run code when iOS starts the app

Some plugins have to start before the page, or without it. HealthKit wakes an app in the background to deliver new samples, and its observer queries have to be running again in `application(_:didFinishLaunchingWithOptions:)`. The generated `AppDelegate` stays Capacitor's, and the plugin needs nothing in it: an Objective-C class of the plugin observes `UIApplication.didFinishLaunchingNotification` from its `+load`, which runs while the app's binary loads, before UIKit starts the launch. Give the plugin's Swift package an Objective-C target beside its Swift one, and list both in its library:

```swift
products: [.library(name: "NotesHealth", targets: ["NotesHealthPlugin", "NotesHealthLaunch"])],
targets: [
    .target(name: "NotesHealthLaunch", path: "ios/Sources/NotesHealthLaunch"),
    .target(
        name: "NotesHealthPlugin",
        dependencies: [.product(name: "Capacitor", package: "capacitor-swift-pm")],
        path: "ios/Sources/NotesHealthPlugin")
]
```

The Objective-C target holds its header in `include/NotesHealthLaunch.h`:

```objc
#import <Foundation/Foundation.h>

@interface NotesHealthLaunch : NSObject
@end
```

and the class in `NotesHealthLaunch.m`, which finds the Swift class by its Objective-C name while the app runs, because the Objective-C target cannot import the Swift one:

```objc
#import <UIKit/UIKit.h>
#import "NotesHealthLaunch.h"

@implementation NotesHealthLaunch

+ (void)load {
    [NSNotificationCenter.defaultCenter addObserverForName:UIApplicationDidFinishLaunchingNotification object:nil queue:nil
        usingBlock:^(NSNotification *notification) {
            [NSClassFromString(@"NotesHealthDelivery") performSelector:@selector(resume)];
        }];
}

@end
```

```swift
import HealthKit

@objc(NotesHealthDelivery)
public class NotesHealthDelivery: NSObject {
    static let store = HKHealthStore()

    @objc public static func resume() {
        let steps = HKQuantityType(.stepCount)
        store.execute(HKObserverQuery(sampleType: steps, predicate: nil) { _, done, _ in done() })
        store.enableBackgroundDelivery(for: steps, frequency: .immediate) { _, _ in }
    }
}
```

A plugin's `load()` comes too late for this: Capacitor calls it while a scene connects and builds the page's bridge, and iOS promises no scene in a background launch. On the iOS 27 simulator, in Debug and Release builds, the observer ran at a launch from the home screen and at a background launch for a finished background download, both times before any scene connected and before Capacitor loaded the plugins. The simulator never wakes an app for HealthKit's background delivery, so try that part on an iPhone.

### Develop against a host on your computer

`sync --host` makes a development build, whose page talks to a server on this computer instead of the declared `origin`:

```sh
pnpm shivaedev-native sync --host http://localhost:3000
```

Name the port of the application's host itself, not of Vite's development server, because only the host answers the phone's page. An iPhone simulator shares the computer's `localhost`. An Android emulator, or a phone on a cable, has a `localhost` of its own, so lend it the port after each start of the device:

```sh
adb reverse tcp:3000 tcp:3000
```

Sign-in, queries and live updates over the socket all go through that one port. Then build and run the debug build from Android Studio, Gradle or Xcode. Run the same `sync` again after a change to the page.

You change nothing else in the application. Inside this build `nativeApp.origin` is the local host, and everywhere else, on the server too, it stays the declared one. So a link to your real site leads to no page in this build, while a link with the app's own scheme does. The page keeps its own origin, so the local host admits it by the same `nativeOrigins`. The login is kept for each host apart, so the one for your real host is still there when you return.

Such a build cannot be shipped by mistake:

- `--host` takes only `http://localhost` with a port. Android permits unencrypted requests to that name alone and only in the debug build, and an iPhone makes its exception for that name alone.
- Gradle builds no release of it, and neither does Xcode. Both say which host the project is for. The `release` command stops before it builds and says so too.
- The phone shows the app as `Dev Notes`, and `sync` prints what it made.

`pnpm shivaedev-native sync` without `--host` returns to the declared origin and removes every trace. Nothing the page and its plugins say to each other goes to the device log, in no build, because the login is part of it. Read the page's console in Chrome's `chrome://inspect` or Safari's Develop menu instead.

### Release to testers

One command takes the app from a commit to the phones of your testers:

```sh
pnpm shivaedev-native release android --build 8 --version 1.2.0
pnpm shivaedev-native release ios --build 8 --version 1.2.0
```

`--version` is what people see, three numbers. `--build` is the number by which the store tells builds apart, and has to be higher than every number the store already has. The command asks the store and names the next free one when yours is taken.

It runs on a Mac and does the same five things each time:

1. It checks everything that would stop it later, before the first minute of building, and lists every problem at once with what to do about it.
2. It builds the page and the project from `src/nativeApp.ts`, as `sync` does.
3. It builds the app and signs it.
4. It opens the signed file and compares it with the declaration: the id, the version, the build number, the page's origin, the permissions, and who signed it. A difference stops the release.
5. It uploads the file to the testers of Google Play's internal testing or to TestFlight. It names no other track.

The signed file stays in `android/releases/` or `ios/releases/`, which git ignores with the rest of the project. What the build tools made on the way stays too, so the next build is faster: `dist-native/`, the build folders in `android/` and beside each Capacitor plugin in `node_modules/`, `ios/DerivedData/`, and Gradle's and Xcode's own caches. You can delete all of it.

`--dry-run` does all of this but the upload, and says where the file would go. Use it to try out your keys. On iOS the signature still comes from Apple, so also a dry run may make a certificate or a provisioning profile in your Apple account.

The command refuses a checkout with changes that are in no commit, a project left over from development whose page comes from another host, and an id, origin or team that is an example, such as `com.example.notes`. `sync` may add lines to `.gitignore`, and the command stops when it does, so run `sync` and commit that file before the first release.

#### Where the keys live

Everything secret stays outside the repository, and the command refuses a key file inside it, also when git ignores the file. It reads these variables:

| Variable                     | For     | What to set it to                                                                                                                        |
| ---------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `ANDROID_SIGNING_STORE_FILE` | Android | The path of the keystore with your upload key                                                                                            |
| `ANDROID_SIGNING_KEY_ALIAS`  | Android | The name of the key inside the keystore                                                                                                  |
| `PLAY_SERVICE_ACCOUNT_FILE`  | Android | The path of the JSON key of a Google Cloud service account. A dry run goes without it and skips the questions to Google Play             |
| `GOOGLE_SERVICES_FILE`       | Android | The path of `google-services.json`. Only needed with the [`push` part](#set-push-up-once)                                                |
| `JAVA_HOME`                  | Android | The folder of a JDK from 21 to 24, because the project's Gradle runs on none above. Without it the `java` on your `PATH` counts          |
| `ANDROID_HOME`               | Android | The folder of the Android SDK. Android Studio's `android/local.properties` counts first                                                  |
| `APPLE_API_KEY_ID`           | iOS     | The ID of an App Store Connect team key                                                                                                  |
| `APPLE_API_ISSUER_ID`        | iOS     | The Issuer ID above the team keys                                                                                                        |
| `APPLE_API_KEY_FILE`         | iOS     | The path of the key's `.p8` file. Without it the command looks where Apple's tools do: `~/.appstoreconnect/private_keys/AuthKey_<ID>.p8` |
| `APPLE_TEAM_ID`              | iOS     | Your team id. Only needed when the declaration has no `association.appleTeam`                                                            |

The variables hold names and paths and no secret, so they may stand in a file. Keep one beside your keys, for example `~/keys/notes.env` with a line such as `ANDROID_SIGNING_KEY_ALIAS=notes-upload` for each. Write out the paths in it from `/`, and put quotes around one with a space: `ANDROID_HOME="/Volumes/My Disk/sdk"`. Load it into your terminal before a release, so that its path stays out of the repository. The variables then hold until you close that terminal:

```sh
set -a; . ~/keys/notes.env; set +a
pnpm shivaedev-native release android --build 8 --version 1.2.0
```

The password of the keystore lives in your Mac's login Keychain. No secret is an argument of a program, where other users of the Mac could read it, and the command takes the secrets it knows out of what it prints when a tool fails. Files on the way to the signed one are in a temporary folder that is gone when the command ends, also when it fails or you stop it with Ctrl-C.

Back up the keystore, its password and the `.p8` file in a password manager. Apple offers the `.p8` for download only once.

#### The first Android release

Do these steps once.

1. Create a [Google Play developer account](https://play.google.com/console/signup). Google charges a fee and checks who you are.
2. In [Play Console](https://play.google.com/console), choose **Create app** and enter the name and the `id` of your declaration as the package name.
3. Install JDK 21, not one above 24, and [Android Studio](https://developer.android.com/studio), which brings the Android SDK. Set `JAVA_HOME` and `ANDROID_HOME`. The command names the SDK package it misses and how to install it.
4. Make your upload key, which proves to Google that a build is yours. Choose a password of plain letters and digits when it asks:

   ```sh
   mkdir -p ~/keys
   "$JAVA_HOME/bin/keytool" -genkeypair -keystore ~/keys/notes-upload.jks -alias notes-upload -keyalg RSA -keysize 2048 -validity 10000
   ```

5. Put that password into the Keychain, under your app's id. The command asks for it, so it does not end up in your shell's history:

   ```sh
   security add-generic-password -s com.example.notes-android-upload -a notes-upload -w
   ```

6. Make the first file. Google Play takes the first build of an app only by hand, so the command stops without `--dry-run`. The dry run needs no service account yet: without `PLAY_SERVICE_ACCOUNT_FILE` it asks Google Play nothing and says which checks it skipped.

   ```sh
   pnpm shivaedev-native release android --build 1 --version 1.0.0 --dry-run
   ```

7. In Play Console, open your app and **Test and release > Testing > Internal testing**. Create a release there, upload the file the command named, and roll it out.
8. If the declaration has an `association`, copy the SHA-256 fingerprint of the **app signing key** from Play Console's page on Play app signing into `playCertificates`, commit, and deploy your site. Google signs the app again with that key, so the upload key's fingerprint is the wrong one. Do this before your testers install the app: Android 14 and lower read the site's `assetlinks.json` only when the app is installed or updated, and Android 15 and higher can take up to a week to read it again.
9. On the **Testers** tab, add the email addresses of your testers. Once the release is out, the tab shows a link, which can take several hours to work the first time. Your testers open it on their phone, accept, and install the app from Google Play.
10. Let the command into Google Play for the next builds. In the [Google Cloud console](https://console.cloud.google.com), create a project, enable the **Google Play Android Developer API** in it, create a service account under **IAM & Admin > Service Accounts**, and under its **Keys** tab add a JSON key, which downloads the file. Then invite the service account's email address in Play Console under **Users and permissions**, with **View app information** and **Release apps to testing tracks** for your app.

Every later build goes out with the command alone. While Google Play still counts the app itself as a draft, it takes a build only as a draft release: the command then says so, and you roll it out in Play Console under **Internal testing**.

An earlier release on internal testing that waits in Play Console, not sent for review or approved and not published, is replaced by the new one. Before you release, send or discard everything in Play Console under **Publishing overview**. Google Play sends the changes of an app for review together, and Google does not document what an upload by a program does with changes that somebody saved there and has not sent for review, such as a release for the public. The command cannot see all of that, such as a new store listing, but it sees releases, and stops while one on another track than internal testing is in one of these states:

- **Not sent for review.** Send it or discard it, because this release could take it along.
- **In review.** Wait until the review ends. Google Play refuses a release while a review runs, unless it may take the review back, which the command never allows. This holds for an internal release in review too.
- **Approved and not published.** Google does not say whether an upload would publish it. The command goes on once that release is published on its planned day or discarded. So an approved release that you hold back also holds back your test builds. Do not publish it only to get a test build out.

#### The first iOS release

Do these steps once.

1. Join the [Apple Developer Program](https://developer.apple.com/programs/enroll/). Apple charges a yearly fee.
2. Install Xcode 26 or newer from the App Store and open it once. With the `tabBar` part it cannot be 27.0.
3. Register the `id` of your declaration as an App ID under [Certificates, Identifiers & Profiles > Identifiers](https://developer.apple.com/account/resources/identifiers/list). If the declaration has an `association`, tick **Associated Domains**. With the `push` part, do the [steps for the iPhone](#set-push-up-once) too.
4. In [App Store Connect](https://appstoreconnect.apple.com), choose **Apps > + > New App** and pick that bundle id.
5. Make a key for the command under **Users and Access > Integrations > App Store Connect API > Team Keys**. Give it **Admin** access. Signing makes a provisioning profile, and developers report that Apple refuses that to a key with a lower role. Download the `.p8` file into `~/.appstoreconnect/private_keys/` and note the key's ID and the Issuer ID.
6. In **Xcode > Settings > Accounts**, sign in, select your team, choose **Manage Certificates** and add an **Apple Distribution** certificate. Export it with a password and back it up too.
7. Release the first build. The team id comes from `association.appleTeam`, or from `APPLE_TEAM_ID`:

   ```sh
   pnpm shivaedev-native release ios --build 1 --version 1.0.0
   ```

8. If the declaration has an `association`, deploy your site before your first tester installs the app. An iPhone reads the site's file when it installs the app, from the copy that Apple keeps of it.
9. Apple processes the build, usually within half an hour. Then open **TestFlight** in App Store Connect and add your testers, who install the app with Apple's TestFlight app. Internal testers are people with a user in your App Store Connect account, and get the build without a review. Everybody else is an external tester, and Apple reviews the first build for them.

The app says in its properties that it uses no encryption beyond HTTPS and what iOS itself provides, which opens the messages of the `push` part, so App Store Connect does not ask about it for each build.

#### When a release fails

A refusal before the build begins with "Nothing was built or uploaded" and lists what to do. So does the one when `sync`, as the first step of the build, leaves a change that is in no commit. A wrong flag or a mistake in `src/nativeApp.ts` is only named. Every other failure ends with a line that says where the build is:

- **The store released nothing.** Remove the cause and run the command again. Google Play shows a build to nobody until the last step, so this is certain up to there.
- **The store may have received the build.** The connection broke, or you stopped the command, after the build was handed over. Wait half an hour and run the same command again: it stops at once if the store has the build, and releases it if not.

#### Permissions from libraries

The bundle for Android may ask only for what the declaration and the manifests of the Capacitor plugins in your `package.json` name. A library behind a plugin can bring a permission that no manifest there names, and the release then stops and says which. Decide on it in the manifest of a Capacitor plugin of your own: name the permission to keep it, or remove it with `tools:node="remove"`. Gradle merges the plugins' manifests in the order in which the application's `package.json` lists them, which package managers keep sorted by name, and the libraries behind them after all plugins, and a removal reaches only the manifests merged after its own. So your plugin removes what a library brings wherever it stands, but what another plugin names only when it sorts before that plugin: `@app/notes-phone` can remove a permission of `@capacitor/haptics`, and `notes-phone` cannot. On iOS a question to the person, such as `NSCameraUsageDescription`, stops the release in the same way. When a plugin of yours asks it, name it with its sentence under [`ios.purposes`](#bring-native-plugins-of-your-own) in the declaration.

#### Try a signed bundle on a phone

Google Play makes the APKs that a phone installs from the bundle, and Google's `bundletool` does the same on your Mac. Install it with `brew install bundletool`, or download `bundletool-all-<version>.jar` from its [releases](https://github.com/google/bundletool/releases) and run it with `java -jar`. The `bundletool` jar in Gradle's cache is a library and does not run. Connect the phone with `adb`, remove the app from it if it came from Google Play, and run:

```sh
bundletool build-apks --connected-device --bundle android/releases/com.example.notes-1.2.0-8.aab --output notes.apks --ks ~/keys/notes-upload.jks --ks-key-alias notes-upload
bundletool install-apks --apks notes.apks
```

`bundletool` asks for the keystore's password. These APKs carry the upload key's signature and not Google Play's, so the site's `assetlinks.json` does not name them.

#### Build a release without the command

A dry run makes the signed file, also without a service account. To make it by hand, start from a checkout with every change in a commit:

```sh
pnpm shivaedev-native sync android
cd android
./gradlew bundleRelease --no-daemon --no-configuration-cache -PappVersion=1.2.0 -PappBuild=8
```

`sync` without `--host` makes the project for a release. Gradle signs the bundle with `ANDROID_SIGNING_STORE_FILE`, `ANDROID_SIGNING_KEY_ALIAS` and the same Keychain entry, and stops when it cannot. Without `--no-daemon` and `--no-configuration-cache`, a Gradle daemon or Gradle's cache keeps the keystore's password. Without `-PappVersion` and `-PappBuild` the version is `1.0.0` and the build number `1`. The bundle is `android/app/build/outputs/bundle/release/app-release.aab`, and nothing in it is checked.

### Update the page without a store release

With the `updates` part, an installed app takes a newer page from its own host: it downloads it in the background, checks its signatures and uses it at the next start, or at once when the person agrees. A fix of the page then reaches people the hour you deploy it, without a store review. Only the page changes this way, the HTML, scripts, styles and pictures that Vite builds; native code and plugins still come with a store build.

#### Set it up once

1. Make the key pair that signs your updates. Name a file outside the repository:

   ```sh
   pnpm shivaedev-native updates keys ~/keys/notes-update.pem
   ```

   The command makes an RSA key of 2048 bits, because the plugin's native code checks with no other kind. It writes the private key into that file, readable by you alone, and prints the public key as a line for the declaration. It never prints the private key, refuses a file inside a git repository and never replaces a key that is there. Keep a copy in a password manager.

   Set the content of that file as the variable `NATIVE_UPDATE_KEY` of the host that builds and runs your site, as a secret where the host offers one. The host gives its build variables to the running service too, so a flaw in the running site could expose the key. If you want the running site never to hold it, leave it off the host and give it only to a separate build, such as a CI job, that runs step 3 and deploys the site with the `dist-updates/` it wrote.

2. Declare the part with the printed public key and the numbers of the first store builds that take updates. Run `sync`, add the plugin it names, and hand the part to `startNative`:

   ```ts
   parts: {
   	updates: { minimumBuild: { android: 1, ios: 1 }, publicKey: "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA…" },
   },
   ```

   ```tsx
   import { updates } from "@shivaedev/native/client/parts/updates.ts";

   startNative(nativeApp, render, { updates });
   ```

3. Make the update in the host's build, after the web build. Set the host's build command to:

   ```sh
   pnpm build && pnpm exec shivaedev-native updates build
   ```

   `updates build` builds the page as `sync` does and writes the page's version into its `index.html`. It packs the page into an archive, encrypts it for the plugin and signs a release that names the archive's SHA-256, the app, the host and the minimum builds, and carries the checksum and the key that only the private key can make for the plugin. It writes both into `dist-updates/` during the build and adds the folder to `.gitignore`, so it is never committed and ships in the deployed image beside `dist/`. While the `dist-updates/` of the build before is on disk, the same page makes the same release again, and a changed page gets a later time than the one before it. A build that starts from a fresh checkout, as a host's usually does, gives each build the time it runs, and a phone that already runs the same page ignores it. The Vite build inside `updates build` runs without `NATIVE_UPDATE_KEY`, so no plugin of the page's build can put the key into the update; `pnpm build` before it runs with every variable of the build, the key included. Without the key it builds the page, writes no update and says so, so previews need no key. With a key that does not belong to the declared public key, it stops, because every phone would refuse what it signed.

4. Serve them from the host. `nativeUpdates(app)` is a Layer of routes like `nativeAssociation`, and reads `dist-updates/` in the folder where the host starts, where the build left it beside `dist/`:

   ```ts
   import { nativeUpdates } from "@shivaedev/native/server/nativeUpdates.ts";

   const routes = Layer.mergeAll(mounted.routes, nativeAssociation(nativeApp), nativeUpdates(nativeApp));
   ```

   The phone asks `/_platform/native-update`, which is never cached, and downloads the archive under its hash, which is cached for good. A host without an update answers that it has none. Without the part the Layer adds no route.

5. Deploy the site, then release the first store builds with the part. `release` refuses a build below its `minimumBuild`, and a host that serves no update or one the declared key did not sign, because a store build with a wrong key could take no update until the next store release.

#### Show what the host offers

`pageUpdate` is an atom that says where the update is, and `takePageUpdate` an action that takes the next step. As with the store's update, the words and the markup are yours:

```tsx
import { useAtomValue } from "@effect/atom-react";
import { pageUpdate, takePageUpdate } from "@shivaedev/native/client/pageUpdate.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";

export function PageUpdateBar() {
	const update = useAtomValue(pageUpdate);
	const take = useAction(takePageUpdate);
	if (update.status === "ready" && !update.unsaved) {
		return (
			<button onClick={() => take.dispatch()} type="button">
				Restart into the new version
			</button>
		);
	}
	if (update.status === "tooOld") {
		return (
			<button onClick={() => take.dispatch()} type="button">
				Update the app in the store
			</button>
		);
	}
	return null;
}
```

| `status`      | What it means                                                                                | What `takePageUpdate` does                                          |
| ------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `none`        | The host has nothing newer for this app, or did not answer                                   | Nothing                                                             |
| `downloading` | The new page is on its way                                                                   | Nothing                                                             |
| `ready`       | The new page is on the phone and starts with the next start. `unsaved` says whether it waits | Restarts into it, and fails with `PageUpdateFailed` while `unsaved` |
| `tooOld`      | The host's page needs a newer store build than this one                                      | Opens the app's page in the store                                   |

A screen where the person types calls `useUnsavedWork(unsaved)` from `@shivaedev/native/client/useUnsavedWork.ts` with whether something there is not saved. The app never restarts into an update while one such screen says so. On the web and in an app without the part, `pageUpdate` stays `none` and `useUnsavedWork` does nothing.

The app asks the host when it starts and each time the person returns to it. A new page starts at the next start of the app, also without a connection, and the login stays: it lives in the Keychain or the Keystore, and the page keeps its origin and with it its web storage.

The phone loads a new page at its start, so the part puts the person back where they were, with the path, query and hash, before your router reads the address. After `takePageUpdate` that is the route on screen when the person restarted, also when they moved on after the update was ready, and back leads to the screens before it, one press for each. Android needs a WebView with the Navigation API for that, which is Chromium 102 or newer; on an older one the first back after a restart leaves the app. A page that loads again by itself while an update waits starts the update on its own screen too. When the update starts with the app, it is the route on screen when the person last left the app, and a link that opened the app still goes to its own screen. The part reopens a route only on the page's own origin, and only for the start that the update began with: a start without an update opens the start page, as before.

#### What a phone refuses

The phone holds only the public key, in the page and in the plugin's native code. The page refuses a release that the private key did not sign or that was changed after signing, one for another app, another host or another channel, one dated more than a day ahead of the phone's clock, and one built no later than the page it runs. The plugin's native code installs only an archive whose SHA-256 and AES key come in blocks that the private key made, so not even a script that runs in the page, such as one that a flaw let in, can install a page that the key did not seal. A failed check or download is written to the host's error log through `/_platform/errors`, as the page's own errors are, and the next check tries again. A damaged download blocks nothing.

A page knows its own version from its `index.html`, which the signed SHA-256 covers, and not from the label the plugin keeps, which whoever calls the plugin chooses. A script in the page can still start a page that the key sealed before. That page then runs as what it is, and the next check brings the newest. A release carries no expiry: whoever controls what the host answers can serve any earlier release that is newer than a phone's page, or none, so the host is part of what you trust.

#### An update that does not start

A new page counts as started once it has drawn something of its own and that still stands a second later. A page that throws while it renders, or draws nothing, is taken back by the phone: on iOS after ten seconds, on Android after thirty, and in either case at the third start that did not work, so a person who closes the blank app and opens it again gets the page before it. The phone never takes that page again, and the host's error log says that the update built at its time did not start and was rolled back, as soon as the host takes reports. A page that draws an error screen of its own, or fails later, counts as started: test a page before you deploy it, as before.

#### Android's permissions

The plugin downloads through AndroidX WorkManager, whose manifest adds `ACCESS_NETWORK_STATE`, `FOREGROUND_SERVICE`, `RECEIVE_BOOT_COMPLETED` and `WAKE_LOCK` to the app, and `release` accepts these four. The plugin never runs a foreground service: from Android 12 on its downloads are expedited jobs. WorkManager declares its service without a foreground service type, and Google Play asks for a declaration only of the types an app uses, so these permissions need none.

#### Native code and `minimumBuild`

A page update cannot change native code. A page that calls a plugin the installed app does not have breaks on every phone that takes it. So when a change adds or changes a plugin or anything native, raise `minimumBuild` to the number of the first store build that has it, in the same commit. Release that store build, then deploy: phones with an older build keep their page and show `tooOld` until the person updates from the store, and the host goes on serving them nothing they cannot run. Raise it also for a page that only works with what a newer store build adds, such as a new permission.

#### Store builds, deploys and rollbacks

- A store build starts with the page it was built with. The host's update of the same page is the same page to a phone, so it is not downloaded again.
- A newer store build throws away every page that the phone downloaded before, also one that waited, and starts with its own. It takes only an update built after it.
- An update that waits starts only if the host still names it when the app starts, or if the host gives no answer within two seconds: without a connection, and also when the host is slow or fails, such as with an error during a deploy. The page that already runs waits for that answer, so the start can take up to two seconds longer, and the new page's own time to start counts only from its first load. One that the host no longer offers is deleted at the next check.
- When you roll the host back to an older build, phones that already run the newer page keep it, because a phone refuses older pages, and phones on which it only waited drop it, unless they start without an answer from the host. To bring every phone back to the old code, deploy a revert as a new build.
- A development build of `sync --host` takes no update and goes back to its own page.

#### When the key is lost or leaked

Without the private key no installed app takes another update. Make a new pair with `updates keys`, put its public key into the declaration and raise `minimumBuild` to the next store build. Deploy the site with the new key first, then release that store build: `release` refuses a build whose host serves an update that the declared key did not sign. Phones with an older build refuse what the new key signs and keep their page, and the host's error log shows each refusal, until the person installs the new build from the store. The `storeUpdates` part offers it to them.

A leaked key lets whoever has it seal pages that installed apps take: from your host, or through a script that a flaw lets into the page. Take the same steps at once, because the older builds trust the leaked key until people update them.

An application tests its screens against updates with `fakeUpdates` from [`@shivaedev/test-kits`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#phones).

### Admit the app's page

The app's page comes from its bundle, not from the host, so its requests carry an origin of their own. `nativeOrigins(app)` returns the two origins, for iOS and then Android. For the declaration above they are `capacitor://app.notes.example.com` and `https://app.notes.example.com`: the host's name without a leading `www.`, behind `app.`. Hand them to the auth declaration, and [identity and the host](https://github.com/ShivaeDev/platform/blob/main/packages/identity/README.md#bundled-native-clients) admit the page with bearer sessions. For the web application nothing changes, and an OAuth client still registers and gets its tokens there from any origin. Only a request to the auth routes that names another origin and carries a cookie or a bearer token, such as one to `/oauth2/userinfo`, now gets 403:

```ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { nativeOrigins } from "@shivaedev/native/nativeOrigins.ts";
import { nativeApp } from "#nativeApp.ts";

export const AppAuth = defineAuth({ nativeOrigins: nativeOrigins(nativeApp), options: {} });
```

The generated projects serve the page on the same name, `app.notes.example.com` here. Serve nothing on that name, because Android answers every request to it from the bundle, and do not change it once people have the app: the page's web storage belongs to its origin.

The page's own origin is not its host either, so `startNative` names the host for it. The web's entry must not, or a preview deployment's clients would connect to the production host.

### Connect the app to the site

With `association`, the site states that the installed app is its own: that the two share saved logins, and which links the app may open. `nativeAssociation(app)` is a Layer of routes that serves the file each system reads:

```ts
import { Layer } from "effect";
import { nativeAssociation } from "@shivaedev/native/server/nativeAssociation.ts";
import { appHost } from "@shivaedev/server/appHost.ts";

const host = appHost({ group, handlers, routes: Layer.mergeAll(mounted.routes, nativeAssociation(nativeApp)), sessions });
```

| Path                                      | Content                                                                                               |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `/.well-known/assetlinks.json`            | The site and the Android app with its Play certificates: shared logins, and opening links if declared |
| `/.well-known/apple-app-site-association` | The iOS app under its Apple team: shared logins, and each declared link                               |

- `appleTeam` is the ten-character id of the Apple developer team that signs the app.
- `playCertificates` are the SHA-256 fingerprints of Play's app-signing certificates, as Play Console shows them, not the upload key's. Play creates them with the first upload, so the list can be empty until then, and the Android file names no app while it is.
- `links` are the paths on the host that open the app: an exact path, or one ending in `/*` for everything below it. Leave the key out and both files allow saved logins only.

Without `association` the Layer adds no route.

The files are the site's half. `shivaedev-native sync` writes the app's half into the projects: the Associated Domains entitlement on iOS, and on Android an `asset_statements` entry that includes the site's file, which [credential sharing](https://developers.google.com/identity/credential-sharing/set-up) asks for, and a verified intent filter with each declared link. The Android file covers the whole host, so that filter alone decides which paths open the app there.

The statements name the host, `notes.example.com`, while the app's page is on `app.notes.example.com`. Whether a password manager offers the site's logins on that page is its own decision, and this package's tests do not cover it, so try it on a phone.

### Install

Applications on `@shivaedev/platform` already have this package and import it by name. A library installs `@shivaedev/native` directly. It needs `effect`, and `react` where the app renders `TabBar`. Every other package it asks for is an optional peer, so an application that only declares its app and serves its association installs nothing more. The command runs on `@effect/platform-node` and `@effect/platform-node-shared`, both in the version of your `effect`, and needs Capacitor and its plugins in the application's own `package.json`, beside `vite`. Do not add Capacitor by hand, because the projects fit one version of it. Run `pnpm shivaedev-native sync`: while a package is missing, it writes nothing and prints the `pnpm add` command with the right versions. Run that command, then `sync` again. In an application that keeps its versions in a pnpm catalog, the command puts them there with `--save-catalog`.

[Quality](https://github.com/ShivaeDev/platform/tree/main/packages/quality#unused-code) counts these packages as used wherever the application imports `defineNativeApp`, and a part's plugin wherever it imports the part, although no file of the application imports them. It counts your own plugin as used too while its `package.json` names no `main` and no `exports`, because then it has native code alone.

Compiling needs a JDK 21 and the Android SDK, or Xcode on a Mac.
