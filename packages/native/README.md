# @shivaedev/native

One declaration of the phone app that wraps your web application, and the server side that app needs: the origins its page calls from, and the files that let Android and iOS connect it to your site.

## Why you want this

A phone app that shows your web application is a separate client with its own identity. Your auth has to admit the origin of its page, Android wants a file on your site that names its signing certificate, and iOS wants another that names its Apple team. Nothing complains when one of them is wrong: the phone just stops offering saved logins. Write the facts once and derive the rest:

```ts
import { defineNativeApp } from "@shivaedev/native/defineNativeApp.ts";

export const nativeApp = defineNativeApp({
	id: "com.example.notes",
	origin: "https://notes.example.com",
	association: {
		appleTeam: "ABCDE12345",
		links: ["/join/*", "/reset-password"],
		playCertificates: [],
	},
});
```

## Using it

### What the package does and does not do

The package holds the declaration and what the application's host does with it. It does not create the Android or iOS project, configure Capacitor or run in the phone's page; the application keeps those itself and repeats the id and the page's hostname there.

### Declare the app

Keep the declaration in one file, such as `src/nativeApp.ts`. It is plain data and the module imports only `effect`, so browser code, server code and build scripts can all read it.

- `id` is the Android application id and the iOS bundle id. Both stores have to accept it, so it is names of letters and digits joined by dots, without `-` or `_`. A store never lets you change it.
- `origin` is the host the app talks to: an `https` origin in lower case with nothing after the host.
- `association` is optional and connects the installed app to the site, as described below.

`defineNativeApp` throws when a value is wrong or a key is unknown, so a mistake stops the program that imports the file. The message says what was expected and where, such as `at ["association"]["links"][1]`, and lists every problem at once. `NativeApp` from `@shivaedev/native/NativeApp.ts` is the declaration's type.

### Admit the app's page

The app's page comes from its bundle, not from the host, so its requests carry an origin of their own. `nativeOrigins(app)` returns the two origins, for iOS and then Android. For the declaration above they are `capacitor://app.notes.example.com` and `https://app.notes.example.com`: the host's name without a leading `www.`, behind `app.`. Hand them to the auth declaration, and [identity and the host](https://github.com/ShivaeDev/platform/blob/main/packages/identity/README.md#bundled-native-clients) admit the page with bearer sessions:

```ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { nativeOrigins } from "@shivaedev/native/nativeOrigins.ts";
import { nativeApp } from "#nativeApp.ts";

export const AppAuth = defineAuth({ nativeOrigins: nativeOrigins(nativeApp), options: {} });
```

Set Capacitor's `server.hostname` to the same name, `app.notes.example.com` here. Serve nothing on that name, because Android answers every request to it from the bundle, and do not change it once people have the app: the page's web storage belongs to its origin.

### Connect the app to the site

With `association`, a phone lets the installed app use the logins saved for the site, and opens the links you list in the app. `nativeAssociation(app)` is a Layer of routes that serves the file each system reads:

```ts
import { Layer } from "effect";
import { nativeAssociation } from "@shivaedev/native/server/nativeAssociation.ts";
import { appHost } from "@shivaedev/server/appHost.ts";

const host = appHost({ group, handlers, routes: Layer.mergeAll(mounted.routes, nativeAssociation(nativeApp)), sessions });
```

| Path                                      | Content                                                                                 |
| ----------------------------------------- | --------------------------------------------------------------------------------------- |
| `/.well-known/assetlinks.json`            | The Android app with its Play certificates: saved logins, and opening links if declared |
| `/.well-known/apple-app-site-association` | The iOS app under its Apple team: saved logins, and each declared link                  |

- `appleTeam` is the ten-character id of the Apple developer team that signs the app.
- `playCertificates` are the SHA-256 fingerprints of Play's app-signing certificates, as Play Console shows them, not the upload key's. Play creates them with the first upload, so the list can be empty until then, and the Android file names no app while it is.
- `links` are the paths on the host that open the app: an exact path, or one ending in `/*` for everything below it. Leave the key out and both files allow saved logins only.

Without `association` the Layer adds no route.

The files are the site's half. A phone acts on them only when the installed app claims the site too: on iOS with the Associated Domains entitlement `webcredentials:notes.example.com`, and `applinks:notes.example.com` for links; on Android with a verified intent filter for the links. The Android file covers the whole host, so the intent filter alone decides which paths open the app there.

### Availability

The package is private to this repository, and npm has no version of it. It needs `effect`.
