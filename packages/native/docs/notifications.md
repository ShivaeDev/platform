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

1. Under **Identifiers**, tick **Push Notifications** on the App ID of your `id`, and there **Broadcast Capability**. Reminders that stay need it. Do not turn it off later, because that cannot be undone. Tick **Time Sensitive Notifications** too, for urgent ones.
2. Register two more App IDs, which need no capability: one with `.push` behind your `id`, such as `com.example.notes.push`, for the extension that opens the messages, and one with `.standing` behind it for the extension that draws reminders that stay.
3. Under **Keys**, make a key with **Apple Push Notifications service (APNs)** for both the sandbox and the production environment. Apple offers its `.p8` file for download once. It is not the key that `release` uses.
4. Set your host's variables: `APNS_KEY` to the content of that file, `APNS_KEY_ID` to its Key ID, `APNS_TEAM_ID` to your team id and `APNS_TOPIC` to your `id`.

## Declare the channel, the buttons and the sounds

```ts
parts: {
	push: {
		actions: {
			usual: [
				{ id: "log", title: "Log it" },
				{ id: "other", opens: true, title: "Something else" },
				{ id: "note", reply: "What did you do?", title: "Write" },
			],
		},
		channel: "Reminders",
		sounds: { chime: "native/chime.wav" },
	},
},
```

Once the person allows notifications, Android's settings list each kind of news under the label that your host gives it. `channel` is the name of one more entry there, for messages that the phone could not open. `actions` is optional and names sets of one to three buttons, from which a message picks one by its name. A button answers your host in the background; with `opens: true` it opens the message's route in the app, and with `reply` the person types an answer right there. `reply` is the words in the empty field. On a reminder that stays on an iPhone such a button opens the route, because nobody can type there.

`sounds` is optional and names the app's own sounds, which [a kind of news picks](https://github.com/ShivaeDev/platform/tree/main/packages/push#choose-how-a-kind-makes-itself-noticed). Each is a WAV file with 16-bit PCM, shorter than 30 seconds, because both phones play that.

The phones know the buttons and the sounds from the declaration, so a new or changed one needs a store release. Until the person has it, their phone rings with its own sound.

Hand `push` from `@shivaedev/native/client/parts/push.ts` to `startNative` [like every part](../README.md#choose-optional-parts).

## Ask the person

The app never asks by itself. The two pieces below ask for you. For a screen of your own, `pushPermission` from `@shivaedev/native/client/pushPermission.ts` is an atom with this phone's status, and `useAction(askForPush)` lets the phone ask:

| Status        | What it means                                                     |
| ------------- | ----------------------------------------------------------------- |
| `off`         | Nobody has asked the person yet                                   |
| `on`          | The phone shows your notifications                                |
| `denied`      | The person said no and can only change it in the phone's settings |
| `unavailable` | The web, or an app without the part                               |

## Let people choose

`NotificationSection` lets a person choose which of the kinds of news that [your host's `definePush`](https://github.com/ShivaeDev/platform/tree/main/packages/push#name-each-kind-of-news) names they get. Put it on the page with the account's settings, where it looks like `AccountSection`:

```tsx
import { NotificationSection } from "@shivaedev/native/client/NotificationSection.ts";

export function Settings() {
	return <NotificationSection />;
}
```

Before the person allowed notifications it shows one row that asks them, and after a no it shows one that opens the phone's settings. On the web it shows nothing. It needs `phonesModule`, which [a later part](#tell-your-host-which-phone-it-is) adds.

| Phone   | What each kind has in the app                                                                                                                              |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iPhone  | "With sound", "Silent" or "Off", because iOS has no settings for one kind. A quiet kind has a switch                                                       |
| Android | Nothing, because the phone's own settings have a sound and a switch for each kind. A kind that starts off, or that somebody chose in the app, has a switch |

A last row opens the phone's settings for the app's notifications.

For a list of your own, use the rows one by one. `kind` is the key in `definePush`:

```tsx
import { NotificationRow } from "@shivaedev/native/client/NotificationRow.ts";
import { NotificationSettingsRow } from "@shivaedev/native/client/NotificationSettingsRow.ts";
import { SettingsGroup } from "@shivaedev/react/client/settingsRows.ts";

export function Reminders() {
	return (
		<SettingsGroup>
			<NotificationRow kind="reminders" />
			<NotificationSettingsRow />
		</SettingsGroup>
	);
}
```

Until the person allowed notifications, `NotificationRow` is a switch that is off, and turning it on asks them. For a button of your own, `useAction(openPhoneSettings)` from `@shivaedev/native/client/phoneSettings.ts` opens the phone's settings. It does nothing where the `phoneSettings` atom there is `undefined`: on the web, and in a store build from before `openPhoneSettings`.

To ask beside the thing itself, such as below the first note, draw your own question with `useNotificationOffer` and the key of the kind:

```tsx
import { useNotificationOffer } from "@shivaedev/native/client/useNotificationOffer.ts";

export function ReminderOffer() {
	const offer = useNotificationOffer("reminders");
	if (offer === undefined) {
		return null;
	}
	return (
		<section aria-label="Notifications">
			<p>Want a reminder when a plant needs water?</p>
			<button disabled={offer.pending} onClick={offer.accept} type="button">
				Yes
			</button>
			<button disabled={offer.pending} onClick={offer.decline} type="button">
				No thanks
			</button>
		</section>
	);
}
```

`accept` lets the phone ask and turns the kind on. A person who declined is never offered this kind again and keeps the choice in the settings.

## Tell your host which phone it is

Add `phonesModule` to the list in `src/client/modules.ts`, beside the [server module](https://github.com/ShivaeDev/platform/tree/main/packages/push#add-it-to-the-app) of push:

```ts
import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { phonesModule } from "@shivaedev/native/client/phonesModule.ts";
import { adminScreens } from "#generated/client/adminScreens.ts";
import { modules } from "#generated/client/modules.ts";

export const appModules = [...modules, phonesModule, adminApp({ screens: adminScreens })] as const;
```

An app on Effect UI adds nothing here: handing `push` to `startNative` is enough. Its settings, offers and questions stand in [Notifications on Effect UI](effect-ui.md).

Once the person has allowed notifications, it registers the phone for whoever is signed in: at each start, after each sign-in and when the phone changes its address. A sign-out with [`useSignOut`](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#sign-out) forgets the phone first, so the next person does not see somebody else's messages. On the web the module does nothing.

## What an iPhone shows

The notifications of one kind of news lie in one stack. A message that [stays](https://github.com/ShivaeDev/platform/tree/main/packages/push#remind-of-something-still-to-do) stands on the lock screen and in the Dynamic Island with its title, its text and its buttons, on iOS 18 and later. `sync` makes the extension that draws it. It stands beside your own [widgets](widgets.md), which stay as they are.

## What a tap does

A tap on the notification opens the message's `route`, as a link would, and takes the notification away unless the message [stays](https://github.com/ShivaeDev/platform/tree/main/packages/push#remind-of-something-still-to-do). Another Android app can open such a route too, so a route must never act by itself.

A button without `opens` sends its answer to `/push/answer` on your host, and what the host says decides what happens to the notification:

| Your host answers | The notification                                    |
| ----------------- | --------------------------------------------------- |
| 200 with a text   | Shows that text instead, without sound and buttons  |
| 204 or 410        | Goes away                                           |
| Anything else     | Stays with its buttons, so the person can try again |

A phone that cannot open a message shows your host's placeholder.
