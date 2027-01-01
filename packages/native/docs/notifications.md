# Notifications

The `push` part is the phone's side of [`@shivaedev/push`](https://github.com/ShivaeDev/platform/tree/main/packages/push#readme), which sends from your host.

## Set push up once

The steps at Google and Apple make everything that [your host's configuration](https://github.com/ShivaeDev/platform/tree/main/packages/push#set-the-keys) asks for. Do them before the first `sync` with the part.

For Android:

1. Create a project in the [Firebase console](https://console.firebase.google.com). Analytics can stay off.
2. Under **Project settings > Your apps**, add two Android apps: one with your `id` as its package name, such as `com.example.notes`, and one with `.debug` behind it, which is the id of every debug build. Skip the steps that change Gradle files.
3. Download `google-services.json`, which then names both apps. Keep it outside the repository, and set `GOOGLE_SERVICES_FILE` to its path wherever you run `sync` or `release` for Android.
4. Under **Project settings > Service accounts**, choose **Generate new private key**. The content of that file is your host's secret `FCM_SERVICE_ACCOUNT`.

For the iPhone, in [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources):

1. Under **Identifiers**, tick **Push Notifications** on the App ID of your `id`, and there **Broadcast Capability**. Reminders that stay need it. Leave it on, because turning it off cannot be undone. Tick **Time Sensitive Notifications** too, for urgent ones.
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

- **`actions`** names sets of one to three buttons, from which a message picks one by its name. A button answers your host in the background. With `opens: true` it opens the message's route in the app, and with `reply` the person types an answer right there, with your words in the empty field. On a reminder that stays on an iPhone such a button opens the route, because nobody can type there.
- **`channel`** is the name that Android's settings show for messages that the phone could not open. Each kind of news has an entry of its own there, under its label.
- **`sounds`** names the app's own sounds, which [a kind of news picks](https://github.com/ShivaeDev/platform/tree/main/packages/push#choose-how-a-kind-makes-itself-noticed). Each is a WAV file with 16-bit PCM, shorter than 30 seconds, because both phones play that.

**A new or changed button or sound needs a store release**, because the phones know them from the declaration.

## Tell your host which phone it is

Hand `push` from `@shivaedev/native/client/parts/push.ts` to `startNative` [like every part](https://github.com/ShivaeDev/platform/tree/main/packages/native#choose-optional-parts), and connect with the phones' contract:

```ts
import { Phones } from "@shivaedev/push/generated/Phones.ts";

export const { api, client } = connect({ ...contracts, account: Account, phones: Phones });
```

The host then hears of the phone by itself, for whoever is signed in. An app on React [adds a module](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/react.md#tell-your-host-which-phone-it-is) instead.

The app never asks by itself whether it may show notifications. One of the three pieces below has to.

## Let people choose

`NotificationSection` is for the page with the settings. Until the phone allows notifications it is one row that asks, or after a no opens the phone's settings. Then it has a row for each [kind of news](https://github.com/ShivaeDev/platform/tree/main/packages/push#name-each-kind-of-news). It shows nothing on the web, so the page needs no condition:

```ts
import { page } from "@shivaedev/client/ui/page.ts";
import { NotificationSection } from "@shivaedev/native/client/ui/NotificationSection.ts";
import { WeighInTime } from "#modules/weight/client/WeighInTime.ts";

export const RemindersPage = page("/settings/reminders", {
	title: "Reminders",
	view: (h, { title }) => h.main(h.h1(title), NotificationSection(h, { below: { weighIn: WeighInTime(h, {}) } })),
	who: "signedIn",
});
```

What stands `below` a kind belongs to it, such as its time. It is a component of yours that draws one row, and it is there only while the kind arrives on this phone. For a line that explains a kind, write `detail` beside its `label` in `news`.

On an iPhone a kind is "With sound", "Silent" or "Off". **On Android most kinds have no row**, because the phone's own settings turn each on and off, and the last row leads there.

## Offer a kind

`NotificationOffer` asks beside the thing itself, with your words. It is a card with two buttons, and it is gone once the person answered:

```ts
import { NotificationOffer } from "@shivaedev/native/client/ui/NotificationOffer.ts";

NotificationOffer(h, "Want a nudge when a day stays empty?", {
	description: "One short message a day at most.",
	kind: "nudges",
	yes: "Yes, nudge me",
});
```

After a yes the phone asks its own question, so don't write "Allow". An offer suits a kind that `startsOff`, because every other one arrives as soon as the person allows notifications anywhere. On a page for `"anybody"` put it in [`checksSession`](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md#the-fields).

## Let the phone ask

Where the page says by itself why, `AskForNotifications` lets the phone ask as soon as the page is open. It draws nothing:

```ts
import { AskForNotifications } from "@shivaedev/native/client/ui/AskForNotifications.ts";

h.main(h.h1(name), Messages(h, {}), AskForNotifications(h, { kind: "messages" }));
```

It asks only for a kind that is on. Offer one that `startsOff`.

## Show whether anything arrives

`notificationsArrive` from `@shivaedev/native/client/ui/notificationsArrive.ts` is true while this phone gets at least one kind. Name it among the `queries` of a `part` or a page, such as for a link that says "On" or "Off".

## What a tap does

A tap on the notification opens the message's `route`, as a link would. **Another Android app can open such a route too, so a route must never act by itself.**

A button without `opens` sends its answer to [your host](https://github.com/ShivaeDev/platform/tree/main/packages/push#answer-a-button). When the host does not answer, the notification stays with its buttons, so the person can try again.
