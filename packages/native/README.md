# @shivaedev/native

One declaration of the phone app that wraps your web application, and everything made from it: the Android and iOS projects, the origins its page calls from, and the files that let both systems connect it to your site.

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

## Using it

### What the package does and does not do

The package holds the declaration, generates the native projects from it and gives the application's host its side. It has no code for the phone's page yet, so the application starts its client there itself. Gradle signs a release build with a key you name, as described below, but the package makes no key, chooses no team for Xcode and uploads nothing.

### Declare the app

Write the declaration in `src/nativeApp.ts` and export it as `nativeApp`. It is plain data and the module imports only `effect`, so browser code, server code and build scripts can all read it.

- `id` is the Android application id and the iOS bundle id. Both stores have to accept it, so it is names of letters and digits joined by dots, without `-` or `_`. Android makes a Java package of it, so no name in it is a word of the Java language, such as `native` or `new`. A store never lets you change it.
- `name` is what the phone writes under the icon.
- `origin` is the host the app talks to: an `https` origin in lower case with nothing after the host but a port, if it is not 443.
- `background` is the color of the launch screen, of the icon behind the mark and of the app until the page draws. The status bar's text is light or dark to suit it.
- `icon` and `mark` are PNG files of 1024x1024 pixels, as paths from the application's folder. The icon is the iOS icon and has no alpha channel, because the App Store refuses one. The mark is the artwork alone on a transparent ground, inside a centered circle 60% as wide as the picture: Android crops it to the launcher's shape, and both launch screens show it.
- `collects` names the data the app collects, in the words of Apple's privacy manifest, such as `EmailAddress`. The manifest says that each is linked to the person, serves the app itself and is not used for tracking.
- `appScheme: true` is optional and lets links that start with the app's id in lower case open it, such as `com.example.notes://signed-in`, which brings a sign-in back from the system browser. Android's debug build has an id of its own and answers to `com.example.notes.debug`.
- `association` is optional and connects the installed app to the site, as described below.

`defineNativeApp` throws when a value is wrong or a key is unknown, so a mistake stops the program that imports the file. The message says what was expected and where, such as `at ["association"]["links"][1]`, and lists every problem at once. `NativeApp` from `@shivaedev/native/NativeApp.ts` is the declaration's type.

### Generate the projects

Run `shivaedev-native sync` in the application's folder after a change to the declaration, the page or the installed plugins, or `shivaedev-native sync android` or `ios` for one of them. It builds the page with `vite build --mode native` into `dist-native/`, writes `capacitor.config.json`, `android/` and `ios/`, and has Capacitor link the page and the native plugins into both. Then Android Studio, Gradle or Xcode build them as they build any other Capacitor project. The page's `index.html` has to say `viewport-fit=cover`, because without it the phone reports no safe areas to the page.

The projects hold what the declaration asks for and nothing else: an app without optional keys asks Android for `INTERNET` alone, and opens no links. Android is told to leave the app's data out of cloud backups and out of the transfer to another Android phone. A file input with `capture` opens the camera on Android, which needs no permission there. A key you remove takes its entries with it on the next run. A run that changes nothing writes nothing, so Gradle and Xcode build only what changed.

Change the declaration, not the projects: a run puts back every generated file that was edited. Native code of your own goes into a local Capacitor plugin, a package with its own Android manifest and Swift package that the application lists in its `package.json`; Capacitor links it like an installed one. Whatever Capacitor plugin the application lists is linked with the permissions its own manifest brings. The projects leave out the Firebase setup of Capacitor's template, so `google-services.json` and push notifications through Firebase are not supported.

`sync` adds what it generates to `.gitignore` when git does not ignore it yet. It checks everything before it writes, and refuses to touch:

- an `android/`, `ios/`, `dist-native/` or `capacitor.config.json` it did not generate, and a `capacitor.config.ts` or `.js`, which Capacitor would read instead. Move or delete them to start generating.
- a link in the projects, `dist-native/` or `capacitor.config.json` that it or Capacitor would write or delete through, because that would reach what the link points to. Your `.gitignore` may be a link, and the file it points to gets the lines.
- a plugin with a link that leads nowhere or back to itself, which stops Capacitor halfway.
- a Capacitor version whose project template has another list of files, or differs in a file that `sync` edits, replaces or leaves out. The message names the version and each file.

### Sign an Android release

`./gradlew assembleRelease` or `./gradlew bundleRelease` in `android/` signs the build, and stops when it cannot. It runs on a Mac, because it takes the password of the keystore and of its key from the login Keychain:

| Where                                                                           | What                             |
| ------------------------------------------------------------------------------- | -------------------------------- |
| The variable `ANDROID_SIGNING_STORE_FILE`                                       | The path of your keystore        |
| The variable `ANDROID_SIGNING_KEY_ALIAS`                                        | The alias of the key inside it   |
| The Keychain, service `com.example.notes-android-upload`, account the key alias | The password of keystore and key |

The service starts with the app's own id. `-PappVersion=1.2.0 -PappBuild=7` set the version people see and the build number Play compares; without them they are `1.0.0` and `1`.

### Admit the app's page

The app's page comes from its bundle, not from the host, so its requests carry an origin of their own. `nativeOrigins(app)` returns the two origins, for iOS and then Android. For the declaration above they are `capacitor://app.notes.example.com` and `https://app.notes.example.com`: the host's name without a leading `www.`, behind `app.`. Hand them to the auth declaration, and [identity and the host](https://github.com/ShivaeDev/platform/blob/main/packages/identity/README.md#bundled-native-clients) admit the page with bearer sessions:

```ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { nativeOrigins } from "@shivaedev/native/nativeOrigins.ts";
import { nativeApp } from "#nativeApp.ts";

export const AppAuth = defineAuth({ nativeOrigins: nativeOrigins(nativeApp), options: {} });
```

The generated projects serve the page on the same name, `app.notes.example.com` here. Serve nothing on that name, because Android answers every request to it from the bundle, and do not change it once people have the app: the page's web storage belongs to its origin.

The page also has to know its host, since its own origin is not it. Only the phone shell names one: in the browser entry, before the first render, call `nameHost` with `origin: nativeApp.origin` and the stored credential if `Capacitor.isNativePlatform()`. The same page on the web must not, or a preview deployment's clients would connect to the production host. The example is in [react's README](https://github.com/ShivaeDev/platform/tree/main/packages/react#name-the-host-of-a-native-shell).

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

Applications on `@shivaedev/platform` already have this package and import it by name. A library installs `@shivaedev/native` directly. It needs `effect`. Everything else is an optional peer, so an application that only declares its app and serves its association installs nothing more. The command runs on `@effect/platform-node` and `@effect/platform-node-shared`, both in the version of your `effect`, and needs Capacitor and its plugins in the application's own `package.json`, beside `vite`. Do not add Capacitor by hand, because the projects fit one version of it. Run `pnpm shivaedev-native sync`: while a package is missing, it writes nothing and prints the `pnpm add` command with the right versions. Run that command, then `sync` again.

Compiling needs a JDK 21 and the Android SDK, or Xcode on a Mac.
