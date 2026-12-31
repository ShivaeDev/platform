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

export const remind = Push.send("ada", "reminders", { id: "fern", title: "The fern" });
```

This reaches every phone on which Ada, a user id of yours, turned notifications on, unless she turned reminders off. The `placeholder` is what a phone shows when it cannot open a message.

This package is the server's half. The phone's half, with the buttons and the question whether notifications are welcome, is the [`push` part of `@shivaedev/native`](https://github.com/ShivaeDev/platform/tree/main/packages/native#readme).

## Name each kind of news

`news` holds everything the app may tell its people, each kind once. A person chooses for each, in this order: on Android in the phone's settings, which list it under its `label` with a sound and a vibration of its own, and on an iPhone in the app, with a sound, silently or not at all. **The key is what their choice is stored under**, so a renamed key forgets it.

| Field       | What it is                                                                       |
| ----------- | -------------------------------------------------------------------------------- |
| `label`     | The words beside the switch                                                      |
| `detail`    | Optional. A line below them. Leave it out when the label says it all             |
| `message`   | Turns what you send about into the message, with the screen that a tap opens     |
| `startsOff` | Optional. `true` when nobody gets this kind until they turn it on                |
| `urgency`   | Optional. [How it makes itself noticed](#choose-how-a-kind-makes-itself-noticed) |
| `sound`     | Optional. The name of a sound of your app, instead of the phone's own            |

Platform stores the choices in the table `push_choices`. [`NotificationSection`](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#let-people-choose) draws the choices.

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

| `urgency`  | On both phones                                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"quiet"`  | It lies in the list, without a sound or a banner. It takes no `sound`                                                                                           |
| `"urgent"` | It also comes through a Focus on an iPhone, and through Do Not Disturb on Android where the person lets reminders through. Keep it for what cannot wait an hour |

`sound` names one of the [`sounds` that the phone's half declares](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#declare-the-channel-the-buttons-and-the-sounds). A reminder that stays on an iPhone rings with the phone's own sound instead, because Apple would read the name.

The person has the last word in the phone's settings. **On Android a kind whose sound changes, or that turns quiet or loud, starts there anew**, without what they had set for it.

## Send a message

`Push.send(owner, kind, about)` queues the kind's message for each phone of that person, and for none when they turned the kind off. Inside a `transact` it belongs to your transaction, so a rollback sends nothing. `message` returns a `title`, a `body` and these:

| Field      | Leave it out when                                                        |
| ---------- | ------------------------------------------------------------------------ |
| `route`    | a tap should only open the app                                           |
| `picture`  | it needs none. A path on your host, or an `https` address                |
| `lifetime` | the message is still worth reading tomorrow. `"3 hours"` drops it later. |
| `actions`  | it has no buttons                                                        |
| `stays`    | it only tells something and leaves nothing to do                         |
| `chip`     | the message does not stay, or needs no word beside the camera            |

The phone loads the `picture` by itself, **without the person's sign-in**, so give it an address that nobody can guess. Keep it below 10 MB. A picture that does not load is left out, and a reminder that stays on an iPhone shows none.

**A message may arrive late, twice or after a newer one.** A phone shows the second copy in place of the first. Only a reminder that stays on an iPhone can stand there twice, when the worker crashes in the moment it sends it. Both go when the app takes it back or its time is over.

A text that is too long for Apple and Google, from about 3 KB, arrives shortened with "…" at its end.

## Remind of something still to do

A message with `stays` is an open task and not news. It stands on the phone until its `lifetime` ends or you take it back, also when the person taps it. It needs a `lifetime`, because a phone may miss that you took it back:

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

`Push.withdraw("ada", "harvest")` takes every notification of that kind that you sent her until now off her phones. Inside a `transact` it belongs to your transaction, like `send`.

`Push.update("ada", "harvest", about)` changes what stands there, without a sound. It shows the kind's message for the new `about` in the same place, and nothing where nothing stands. The `lifetime` runs on from the first message.

Two more fields show how far something is:

| Field       | What the phone shows                                                                   |
| ----------- | -------------------------------------------------------------------------------------- |
| `progress`  | A bar, from `0` to `1`                                                                 |
| `countdown` | The time that is left until this `DateTime.Utc`, which the phone counts down by itself |

Without a `chip`, the time or else the percentage stands beside the camera. Apple slows an app down that changes something many times an hour, so send the steps that matter.

The `chip` is the word beside the camera. Keep it under seven characters, because a longer one can be cut.

| Phone                | How it stands                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Android              | A notification that stays when the person clears the others                                                                          |
| Android 16 and later | With a `chip`, also beside the camera, where the phone's maker allows it. The person can swipe such a one away by itself             |
| iPhone with iOS 18   | A Live Activity on the lock screen and, where the iPhone has one, in the Dynamic Island. **It goes after eight hours at the latest** |
| Any other iPhone     | A message like any other: nothing takes it back, and it goes when the person clears it                                               |

An iPhone also gets the ordinary message when the person turned Live Activities off for the app, when Apple gives the app no channel, or when the installed app is from before `@shivaedev/native` could show one. Apple gives an app 10,000 channels, and each reminder that stands on an iPhone takes one until its time is over.

## Add it to the app

`registration` is the server module: the tables, the phones, the queue and its worker. Export it from any source file of yours, and the [generated module list](https://github.com/ShivaeDev/platform/tree/main/packages/build#readme) takes it in:

```ts
import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const pushRegistration = Push.registration satisfies AppModule;
```

An app that writes its list by hand names it in `appModules([...])`. The description of the app needs [`jobs`](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs), because every message is a job. Define push once per app.

In the browser, add [`phonesModule`](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#tell-your-host-which-phone-it-is) to your client modules. It registers the phone for whoever is signed in on it.

`pnpm migrate` makes the tables. An app that made them in a migration of its own keeps that migration, and nothing is made twice.

## Set the keys

The worker reads them at its start. [Native's guide](https://github.com/ShivaeDev/platform/tree/main/packages/native#readme) says where to get them at Apple and Google.

| Variable              | What it holds                                                                            |
| --------------------- | ---------------------------------------------------------------------------------------- |
| `APNS_KEY`            | The content of Apple's `.p8` file, for a key of both the sandbox and the production kind |
| `APNS_KEY_ID`         | That key's ID                                                                            |
| `APNS_TEAM_ID`        | Your Apple team id                                                                       |
| `APNS_TOPIC`          | The app's bundle id, such as `com.example.notes`                                         |
| `FCM_SERVICE_ACCOUNT` | The whole JSON of the Firebase service account key                                       |

Without them, a worker on your own machine prints each notification in the terminal. **A deployment starts without them too, and then every message fails for good**, with `APNs is not configured: set APNS_KEY` as the reason.

## Whose phone it is

**A new password removes all of a person's phones**, so a lost phone gets no more of their messages. The phone they keep is back as soon as it has its new session. A sign-out on the phone removes that phone, and so does anything else that ends its session, such as an administrator who ends it on the Sessions page, or 90 days in which nobody opened the app. A phone belongs to the person who registered it last. Messages that still wait for the person before are dropped. A phone that no longer has the app is forgotten at the next message.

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

Pass it to the host's `routes`; it serves `POST /push/answer`. `action` is the button's id and `data` is what you sent with the message. `text` is what the person typed, for a button that takes a [`reply`](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#declare-the-channel-the-buttons-and-the-sounds). The text you return replaces the notification, and `undefined` removes it.

The person need not be signed in: the message itself carries the right to answer once, for a week, on whichever phone is first. When your function fails, nothing is saved and the next tap tries again.

## Find out why a message did not arrive

Sending is a job in the queue `push.deliveries`, so a failed one is on the [Jobs page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#make-the-jobs-page-easy-to-read) with Apple's or Google's reason. When a provider is down or refuses your keys, the job tries again for about an hour.

`BadDeviceToken` or `DeviceTokenNotForTopic` usually means that `APNS_TOPIC` is not the id of the app on that phone.

## What stays private

Apple, Google, the job queue and the logs see the placeholder and sealed text, also of a reminder that stays. **Your database does not hide the messages from somebody who can read it**: it holds the phones' keys and the `data` of each answer in plain text. The owner's id is not sealed either.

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

`shown` is the notification as the phone shows it, and `showing` lists what still stands there after a withdrawal. An iPhone keeps a reminder in sight unless you call `allowsNoLiveActivities`. `uninstall`, `renewKey` and `renewToken` let a phone change on the way.

## Install

```sh
pnpm add @shivaedev/push effect
```
