# Notifications

The `push` part is the phone's side of [`@shivaedev/push`](https://github.com/ShivaeDev/platform/tree/main/packages/push#readme), which sends from your host. Google and Apple carry only sealed text, and only the phone has the key that opens it.

## Set push up once

The steps at Google and Apple make everything that [your host's configuration](https://github.com/ShivaeDev/platform/tree/main/packages/push#set-the-keys) asks for. Do them before the first `sync` with the part.

For Android:

1. Create a project in the [Firebase console](https://console.firebase.google.com). Analytics can stay off.
2. Under **Project settings > Your apps**, add two Android apps: one with your `id` as its package name, such as `com.example.notes`, and one with `.debug` behind it, which is the id of every debug build. Skip the steps that change Gradle files.
3. Download `google-services.json`, which then names both apps. Keep it outside the repository, and set `GOOGLE_SERVICES_FILE` to its path wherever you run `sync` or `release` for Android.
4. Under **Project settings > Service accounts**, choose **Generate new private key**. The content of that file is your host's secret `FCM_SERVICE_ACCOUNT`.

For the iPhone, in [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources):

1. Under **Identifiers**, tick **Push Notifications** on the App ID of your `id`.
2. Register a second App ID with `.push` behind your `id`, such as `com.example.notes.push`. It belongs to the extension that opens the messages and needs no capability.
3. Under **Keys**, make a key with **Apple Push Notifications service (APNs)** for both the sandbox and the production environment. Apple offers its `.p8` file for download once. It is not the key that `release` uses.
4. Set your host's variables: `APNS_KEY` to the content of that file, `APNS_KEY_ID` to its Key ID, `APNS_TEAM_ID` to your team id and `APNS_TOPIC` to your `id`.

## Declare the channel and the buttons

```ts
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
```

`channel` is the name that Android shows in its settings. `actions` is optional and names sets of one to three buttons, from which a message picks one by its name. A button answers your host in the background; with `opens: true` it opens the message's route in the app.

The phones know the buttons from the declaration, so a new or changed button needs a store release.

Hand `push` from `@shivaedev/native/client/parts/push.ts` to `startNative` [like every part](../README.md#choose-optional-parts).

## Ask the person

The app never asks by itself. Your screen does, when a notification makes sense to the person:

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

The status is `unavailable` on the web and in an app without the part.

## Tell your host which phone it is

Add `phonesModule` to the list in `src/client/modules.ts`, beside the [server module](https://github.com/ShivaeDev/platform/tree/main/packages/push#add-it-to-the-app) of push:

```ts
import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { phonesModule } from "@shivaedev/native/client/phonesModule.ts";
import { adminScreens } from "#generated/client/adminScreens.ts";
import { modules } from "#generated/client/modules.ts";

export const appModules = [...modules, phonesModule, adminApp({ screens: adminScreens })] as const;
```

Once the person has allowed notifications, it registers the phone for whoever is signed in: at each start, after each sign-in and when the phone changes its address. A sign-out with [`useSignOut`](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#sign-out) forgets the phone first, so the next person does not see somebody else's messages. On the web the module does nothing.

## What a tap does

A tap on the notification opens the message's `route`, as a link would. Another Android app can open such a route too, so a route must never act by itself.

A button without `opens` sends its answer to `/push/answer` on your host, and what the host says decides what happens to the notification:

| Your host answers | The notification                                    |
| ----------------- | --------------------------------------------------- |
| 200 with a text   | Shows that text instead, without sound and buttons  |
| 204 or 410        | Goes away                                           |
| Anything else     | Stays with its buttons, so the person can try again |

A phone that cannot open a message shows your host's placeholder.
