# @shivaedev/push

Notifications to your app's phones, straight through Apple and Google. Each message is sealed on your server so that only the phone it is for can read it, and a button on the notification can answer your server.

```ts
import { Schema } from "effect";
import { definePush } from "@shivaedev/push/server/definePush.ts";

export const Push = definePush({
	placeholder: { title: "Notes", body: "You have a new reminder" },
	answers: { schema: Schema.Struct({ noteId: Schema.String }) },
	news: {
		reminders: {
			label: "Reminders",
			message: (note: { readonly id: string; readonly title: string }) => ({
				title: "Water the plants",
				body: `${note.title} needs water`,
				route: `/notes/${note.id}`,
				actions: { set: "usual", data: { noteId: note.id } },
			}),
		},
	},
});

declare module "@shivaedev/push/Kind.ts" {
	interface Register {
		readonly push: typeof Push;
	}
}

export const remind = Push.send("ada", "reminders", { id: "fern", title: "The fern" });
```

This reaches every phone on which Ada, a user id of yours, turned notifications on, unless she turned reminders off. The `placeholder` is what a phone shows when it cannot open a message. The `declare module` tells your pages which kinds of news there are.

This package is the server's half. The phone's half, with the buttons and the question whether notifications are welcome, is the [`push` part of `@shivaedev/native`](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md).

## Name each kind of news

`news` holds everything the app may tell its people, each kind once, in the order in which the settings show them. A person chooses for each kind: on Android in the phone's settings, and on an iPhone in the app. `startsOff: true` is for a kind that nobody gets until they turn it on.

**The key is what their choice is stored under**, so a renamed key forgets it. Rename it in a migration too: `update push_choices set kind = 'new' where kind = 'old'`.

## Choose how a kind makes itself noticed

Without an `urgency`, a message rings and shows a banner:

```ts
leaks: {
	label: "The watering leaks",
	urgency: "urgent",
	sound: "drip",
	message: ({ plant }: { readonly plant: string }) => ({ title: `The ${plant} stands in water`, body: "Close the tap." }),
},
```

- **`"quiet"`** lies in the list, without a sound or a banner.
- **`"urgent"`** also comes through a Focus on an iPhone, and through Do Not Disturb on Android where the person lets reminders through. Keep it for what cannot wait an hour.

`sound` names one of the [`sounds` that the phone's half declares](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#declare-the-channel-the-buttons-and-the-sounds).

**On Android a kind whose sound changes, or that turns quiet or loud, starts there anew**, without what the person had set for it.

## Send a message

`Push.send(owner, kind, about)` queues the kind's message for each phone of that person. Inside a `transact` it belongs to your transaction, so a rollback sends nothing.

- **The phone loads a `picture` without the person's sign-in**, so give it an address that nobody can guess. Keep it below 10 MB, or it is left out.
- **Give a message that is worthless tomorrow a `lifetime`**, such as `"3 hours"`. A phone that was off until then does not show it.
- **A message may arrive late or after a newer one**, so its text has to be true on its own.

## Remind of something still to do

A message with `stays` is an open task and not news. It stands on the phone until its `lifetime` ends or you take it back, also when the person taps it:

```ts
harvest: {
	label: "Something is ripe",
	message: ({ plant }: { readonly plant: string }) => ({
		title: `Pick the ${plant}`,
		body: "It is ripe today.",
		lifetime: "14 hours",
		stays: true,
		chip: "Harvest",
	}),
},
```

`Push.withdraw("ada", "harvest")` takes every notification of that kind that you sent her until now off her phones. `Push.update("ada", "harvest", about)` changes what stands there, without a sound, and shows nothing where nothing stands. Inside a `transact` both belong to your transaction.

`progress`, from `0` to `1`, shows a bar, and `countdown` the time that is left until a `DateTime.Utc`, which the phone counts down by itself. Send an update only for the steps that matter, because an iPhone holds back an app that changes something many times an hour.

The `chip` is the word beside the camera. Keep it under seven characters, because a longer one can be cut.

On an iPhone the message is a Live Activity and **goes after eight hours at the latest**. Before iOS 18, and where the person turned Live Activities off, it is a message like any other, which you cannot take back.

## Add it to the app

`registration` is the server module: the tables, the phones, the queue and its worker. Export it from any source file of yours, and your app finds it:

```ts
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const pushRegistration = Push.registration satisfies AppModule;
```

The description of the app needs [`jobs`](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs), because every message is a job.

In the browser, [tell your host which phone it is](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#tell-your-host-which-phone-it-is).

## Set the keys

The worker reads them at its start. [Set push up once](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#set-push-up-once) says where to get them at Apple and Google.

| Variable              | What it holds                                      |
| --------------------- | -------------------------------------------------- |
| `APNS_KEY`            | The content of Apple's `.p8` file                  |
| `APNS_KEY_ID`         | That key's ID                                      |
| `APNS_TEAM_ID`        | Your Apple team id                                 |
| `APNS_TOPIC`          | The app's bundle id, such as `com.example.notes`   |
| `FCM_SERVICE_ACCOUNT` | The whole JSON of the Firebase service account key |

Without them, a worker on your own machine prints each notification in the terminal. **A deployment starts without them too, and then every message fails for good**, with `APNs is not configured: set APNS_KEY` as the reason.

## Whose phone it is

A phone belongs to the person who registered it last. A sign-out removes it, and so does everything else that ends its session. **A new password removes all of a person's phones**, so a lost phone gets no more of their messages. The phone they keep is back as soon as it has its new session.

## Answer a button

```ts
export const pushAnswers = Push.answerRoute(({ owner, action, data }) =>
	Effect.gen(function* () {
		if (action !== "log") {
			return undefined;
		}
		yield* logWatering(owner, data.noteId);
		return { title: "Logged", body: "The fern is watered" };
	}),
);
```

Pass it to the host's `routes`. `action` is the button's id, `data` is what you sent with the message, and `text` is what the person typed, for a button that takes a [`reply`](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#declare-the-channel-the-buttons-and-the-sounds). The text you return replaces the notification, and `undefined` removes it.

**The person need not be signed in:** the message itself carries the right to answer once, for a week. So let a button do only what its message is about. When your function fails, nothing is saved and the next tap tries again.

## Find out why a message did not arrive

Sending is a job in the queue `push.deliveries`, so a failed one is on the [Jobs page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#make-the-jobs-page-easy-to-read) with Apple's or Google's reason. When a provider is down or refuses your keys, the job tries again for about an hour.

`BadDeviceToken` or `DeviceTokenNotForTopic` usually means that `APNS_TOPIC` is not the id of the app on that phone.

## What stays private

Apple, Google, the job queue and the logs see the placeholder and sealed text. The owner's id is not sealed. **Your database does not hide the messages from somebody who can read it**: it holds the phones' keys and the `data` of each answer in plain text.

[The wire format](https://github.com/ShivaeDev/platform/blob/main/packages/push/docs/wire-format.md) is for you if you write another app that reads these messages.

## Test it

`pushPhones()` makes phones for a story, without Apple and Google. Give its `layer` as `replacements` to the host and to the worker, which sends the messages. In an app from `create-app` that is `startHost({ replacements: phones.layer })` and `startWorker({ replacements: phones.layer })`, and `protocol` comes from `host.signedIn("ada")`:

```ts
import { Effect } from "effect";
import { FetchHttpClient } from "effect/http";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { pushPhones } from "@shivaedev/push/server/pushPhones.ts";

const phones = yield* pushPhones();
const ada = yield* makeClient({ phones: Phones }, { protocol }).client;

const registration = yield* phones.askForPush("Ada's phone");
yield* ada["phones.register"](registration);
yield* remind;

const shown = yield* phones.nextPush("Ada's phone");
const answered = yield* phones.answer(appUrl, shown, "log").pipe(Effect.provide(FetchHttpClient.layer));
```

`shown` is the notification as the phone shows it, and `showing` lists what still stands there after a withdrawal.

## Install

```sh
pnpm add @shivaedev/push effect
```
