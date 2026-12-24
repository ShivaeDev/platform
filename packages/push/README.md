# @shivaedev/push

Notifications to your app's phones, straight through Apple and Google. Each message is sealed on your server so that only the phone it is for can read it, and a button on the notification can answer your server.

```ts
import { Schema } from "effect";
import { definePush } from "@shivaedev/push/server/definePush.ts";

export const Push = definePush({
	placeholder: { title: "Notes", body: "You have a new reminder" },
	answers: { schema: Schema.Struct({ noteId: Schema.String }) },
});

export const remind = Push.send("ada", {
	title: "Water the plants",
	body: "The fern needs water",
	route: "/notes/fern",
	actions: { set: "usual", data: { noteId: "fern" } },
});
```

This reaches every phone on which Ada, a user id of yours, turned notifications on. The `placeholder` is what a phone shows when it cannot open a message.

This package is the server's half. The phone's half, with the buttons and the question whether notifications are welcome, is the [`push` part of `@shivaedev/native`](https://github.com/ShivaeDev/platform/tree/main/packages/native#readme).

## Send a message

`Push.send(owner, message)` queues the message for each phone of that person. Inside a `transact` it belongs to your transaction, so a rollback sends nothing.

| Field      | Leave it out when                                                        |
| ---------- | ------------------------------------------------------------------------ |
| `route`    | a tap should only open the app                                           |
| `lifetime` | the message is still worth reading tomorrow. `"3 hours"` drops it later. |
| `actions`  | it has no buttons                                                        |

**A message may arrive late, twice or after a newer one.** A phone shows the second copy in place of the first.

The whole message has to fit into 4 KB, so keep the body well under 3 KB. Otherwise `send` fails with `PushTooLarge`.

## Add it to the app

1. Make the tables, with a numbered migration of yours that exports `pushMigration`:

   ```ts
   export { pushMigration as default } from "@shivaedev/push/server/pushMigration.ts";
   ```

2. Give the web process `Push.producerLayer`, which holds the phones and sends, and the route for the buttons.
3. Run `Push.workerLayer` in the worker process:

   ```ts
   import { Layer } from "effect";
   import { FetchHttpClient } from "effect/http";
   import { pushTransportLayer } from "@shivaedev/push/server/pushTransportLayer.ts";

   export const pushWorker = Push.workerLayer.pipe(Layer.provide(pushTransportLayer()), Layer.provide(FetchHttpClient.layer));
   ```

In a module's registration, `Push.producerLayer` goes into `services` and `pushWorker` into `workers`. The host connects both to the app's database, and to pg-boss when the [app's description has `jobs`](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs). Define push once per app.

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

## Remember a person's phones

The app sends its registration at each start, after a sign-in and whenever it changes. Store it for the signed-in person, and forget it when they sign out:

```ts
import { Option, Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { Subject } from "@shivaedev/identity/subject.ts";
import { PushDevices } from "@shivaedev/push/server/PushDevices.ts";
import { PushRegistration } from "@shivaedev/push/wire.ts";

export const RegisterPhone = command("registerPhone", {
	payload: PushRegistration,
	*run(registration) {
		const { id } = yield* Subject;
		yield* (yield* PushDevices).register(id, registration);
	},
});

export const ForgetPhone = command("forgetPhone", {
	payload: Schema.Struct({ token: Schema.String }),
	*run({ token }) {
		const { id } = yield* Subject;
		const devices = yield* PushDevices;
		if (Option.exists(yield* devices.find(token), ({ owner }) => owner === id)) {
			yield* devices.forget(token);
		}
	},
});
```

**A new password removes all of a person's phones**, so a lost phone gets no more of their messages. The phone they keep is back once the app has sent its registration again. A phone belongs to the person who registered it last. Messages that still wait for the person before are dropped. A phone that no longer has the app is forgotten at the next message.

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

Pass it to the host's `routes`; it serves `POST /push/answer`. `action` is the button's id and `data` is what you sent with the message. The text you return replaces the notification, and `undefined` removes it.

The person need not be signed in: the message itself carries the right to answer once, for a week, on whichever phone is first. When your function fails, nothing is saved and the next tap tries again.

## Find out why a message did not arrive

Sending is a job in the queue `push.deliveries`, so a failed one is on the [Jobs page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#make-the-jobs-page-easy-to-read) with Apple's or Google's reason. When a provider is down or refuses your keys, the job tries again for about an hour.

`BadDeviceToken` or `DeviceTokenNotForTopic` usually means that `APNS_TOPIC` is not the id of the app on that phone.

## What stays private

Apple, Google, the job queue and the logs see the placeholder and sealed text. **Your database does not hide the messages from somebody who can read it**: it holds the phones' keys and the `data` of each answer in plain text. The owner's id is not sealed either.

[The wire format](https://github.com/ShivaeDev/platform/blob/main/packages/push/docs/wire-format.md) is for you if you write another app that reads these messages.

## Test it

`pushPhones()` makes phones for a story, without Apple and Google. Give its `layer` to `Push.workerLayer` in place of `pushTransportLayer()`:

```ts
import { pushPhones } from "@shivaedev/push/server/pushPhones.ts";

const phones = yield* pushPhones();

const registration = yield* phones.askForPush("Ada's phone");
yield* registerPhone(registration);
yield* remind;

const shown = yield* phones.nextPush("Ada's phone");
const answered = yield* phones.answer(appUrl, shown, "log");
```

`shown` is the notification as the phone shows it. `uninstall`, `renewKey` and `renewToken` let a phone change on the way.

## Install

```sh
pnpm add @shivaedev/push effect
```
