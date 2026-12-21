# @shivaedev/push

Send notifications to your app's people on their phones straight through Apple's APNs and Google's FCM, with each message sealed so only the phone it is for can read it, delivered by durable jobs, and answered from the notification's own buttons.

## Why you want this

A notification service in the middle reads every message your app sends, and wiring APNs and FCM yourself means provider tokens, HTTP/2, OAuth grants, retries and dead tokens before the first reminder arrives. Here the app hands over a title and a body; the phone's own key seals them, the provider carries only sealed text under your placeholder, the phone opens it, and a button press comes back to your handler:

```ts
yield* Notes.send(note.owner, {
	title: "Water the plants",
	body: "The fern needs water",
	route: `/notes/${note.id}`,
	actions: { set: "usual", data: { noteId: note.id } },
});
```

Every phone that `note.owner` allowed notifications on shows "Water the plants". If the phone cannot open the seal, it shows the app's placeholder instead, and a tap opens the app.

## Using it

### How to think about it

The phone makes a **device key**, 32 random bytes that never leave it except inside its **registration**, which the app's server stores against the person who owns the phone. The **owner** is the app's own string id for that person, usually the user id.

Sending a message seals its text once per device with that device's key and queues one **delivery** job per device. The job sends the sealed text to APNs for an iPhone and to FCM for an Android phone, together with the **placeholder**, the app's own title and body that the phone shows when it cannot open the seal. Providers, job storage and logs never see the message's text.

A provider's answer decides what happens next: a token the provider no longer knows means the app is gone from that phone, so the device is forgotten; an outage or rate limit means the job tries again later; a refusal of the notification itself fails the job for good.

A message can carry an **action set**, the name of a set of buttons the phone side declares. The server then issues an **answer token** for the message and seals it in with the text. A button that runs in the background posts the token and the button's id to the app's `/push/answer` route, where the app's handler decides what happens and what the notification shows afterwards.

### Once per app: configure the providers

The worker reads these environment variables. Each platform sends through its provider once its variables are set.

| Variable              | What it holds                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `APNS_KEY`            | The contents of the `.p8` file of an Apple push key (an EC P-256 private key in PKCS#8 PEM), from the Apple Developer account's Keys. |
| `APNS_KEY_ID`         | That key's ten-character Key ID.                                                                                                      |
| `APNS_TEAM_ID`        | The Apple Developer Team ID that owns the key.                                                                                        |
| `APNS_TOPIC`          | The iOS app's bundle id, such as `com.example.notes`.                                                                                 |
| `FCM_SERVICE_ACCOUNT` | The whole JSON of a Firebase service account key, from the Firebase project's Service accounts settings.                              |

`APNS_KEY_ID`, `APNS_TEAM_ID` and `APNS_TOPIC` are required once `APNS_KEY` is set. A key or service account that cannot be read stops the worker at startup with a configuration error that names the variable and leaves out its value. Without a platform's variables, a development or test process prints each notification for that platform in the terminal, opened as the phone would open it, and a deployment fails the delivery for good with `APNs is not configured: set APNS_KEY` or `FCM is not configured: set FCM_SERVICE_ACCOUNT`.

The worker signs an APNs provider token with the key and reuses it for 50 minutes, under Apple's one-hour limit. It sends to `api.sandbox.push.apple.com` for a registration whose `apns` is `development` and to `api.push.apple.com` for `production`, over HTTP/2. For FCM it signs an RS256 grant with the service account's key, exchanges it at the account's `token_uri` for an access token, and reuses that token for later messages.

### Once per app: define push and run its migration

```ts
import { Schema } from "effect";
import { definePush } from "@shivaedev/push/server/definePush.ts";

export const Notes = definePush({
	name: "notes-push",
	placeholder: { title: "Notes", body: "You have a new reminder" },
	answers: { schema: Schema.Struct({ noteId: Schema.String }), lifetime: "1 day" },
});
```

`name` names the delivery queue. `placeholder` is the app's copy that a phone shows when it cannot open a message. `answers` is needed only for messages with actions: its `schema` describes the data the app attaches to a message and receives back with an answer, and `lifetime`, a week by default, is how long an answer token stays valid.

Add `pushMigration` from `@shivaedev/push/server/pushMigration.ts` as one of the app's numbered migrations. It creates `push_devices` and `push_answers`. Both mark their `owner` column with sql's `owner`, so identity's account export and erasure include them.

```ts
import { Migrator } from "effect/sql";
import { pushMigration } from "@shivaedev/push/server/pushMigration.ts";

const migrations = { loader: Migrator.fromRecord({ "0007_push": pushMigration }) };
```

The definition returns the pieces to compose:

- `producerLayer` gives the web process `send` and the device storage. It needs the app's shared `PgBoss` service and `SqlClient`.
- `workerLayer` runs the delivery worker. Provide it `pushTransportLayer()` from `@shivaedev/push/server/pushTransportLayer.ts`, which reads the variables above and needs a native `HttpClient`, such as `FetchHttpClient.layer`, for FCM.
- `answerRoute(handler)` is a Layer of routes for the host's `routes`, beside the app's other routes.

```ts
import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { pushTransportLayer } from "@shivaedev/push/server/pushTransportLayer.ts";

const pushWorker = Notes.workerLayer.pipe(Layer.provide(pushTransportLayer()), Layer.provide(FetchHttpClient.layer));
```

### Every feature: register phones

The phone side gives the app a registration once its person allows notifications, and again when its token changes. The app's server decodes it with `PushRegistration` from `@shivaedev/push/wire.ts` and stores it for the signed-in person:

```ts
import { Effect } from "effect";
import { PushDevices } from "@shivaedev/push/server/PushDevices.ts";

const allowNotifications = Effect.fn("Notifications.allow")(function* (owner: string, registration: PushRegistration) {
	yield* (yield* PushDevices).register(owner, registration);
});
```

A registration is `{ platform: "ios", token, key, apns: "development" | "production" }` or `{ platform: "android", token, key }`, with the device key in standard base64. `register` stores the phone by its token: registering the same token again, for the same owner or another, replaces the stored owner and key, so a phone that changes hands stops receiving the earlier owner's messages. `forget(token)` removes a phone, such as when its person turns notifications off or signs out, and `ofOwner(owner)` lists an owner's phones.

### Every feature: send

`send(owner, message)` takes a `title` and `body`, and optionally a `route` such as `/notes/fern` that a tap opens, a `collapseId` that APNs uses to replace an earlier notification with the same id, and `actions: { set, data }`. It returns `{ id, devices }`: the message id inside the seal and how many phones it was queued for. An owner without phones gets nothing and `devices` is 0.

A message must fit both providers' 4096-byte payloads after sealing, together with the placeholder. `send` measures the payload before it queues anything and fails with `PushTooLarge` from `@shivaedev/push/server/PushTooLarge.ts`, carrying `bytes` and `limit`, when it would not fit. The sealed text grows by about a third over the message's JSON, so a body stays well under 3 KB.

### Every feature: answer from a button

```ts
const routes = Notes.answerRoute(({ owner, action, data }) =>
	Effect.gen(function* () {
		if (action !== "log") {
			return undefined;
		}
		yield* logWatering(owner, data.noteId);
		return { title: "Logged", body: "The fern is watered" };
	}),
);
```

The route takes `POST /push/answer` with the JSON `{ answer, action }`. It needs no session, because the answer token is the capability and travels only inside the seal. An answer token that is unknown, past its lifetime or already used answers 410, and the phone removes the notification. Otherwise the handler runs with the message's owner, the button's id and the data the app attached; returning `{ title, body }` answers 200 with that text, which replaces the notification's, and returning `undefined` answers 204, which removes it.

Each answer token works once across all the owner's phones. The handler runs in the transaction that takes the token, so a handler that fails leaves the token unused and the next tap tries again.

### Testing with phones that stand in for Apple and Google

`pushPhones()` from `@shivaedev/push/server/pushPhones.ts` is a scoped Effect that gives an app's story kit phones without Apple or Google. Provide its `layer` to `workerLayer` in place of `pushTransportLayer()`:

- `askForPush(name, platform?, apns?)` makes a phone with its own device key and returns the registration it would send; the story registers it through the app's own path.
- `nextPush(name)` waits for the next notification that reaches the phone, and `received(name)` lists them. Each is what the phone shows: `{ id, title, body, route?, actions?, answer? }` opened with its key, or the placeholder's `title` and `body` when the seal does not open.
- `uninstall(name)` removes the app from the phone, so the next delivery finds its token gone and the device is forgotten.
- `answer(origin, notification, action)` taps a background button: it posts to the app's answer route at `origin` with the native `HttpClient` from the environment and returns `{ outcome: "replaced", title, body }`, `{ outcome: "removed" }` or `{ outcome: "gone" }`.
- `open(name, sealed)` opens a sealed text with the phone's key, for stories that look at a provider request.

### The sealed envelope

The sealed text is `base64(nonce || ciphertext || tag)`: AES-256-GCM with the device key, a random 12-byte nonce, a 16-byte tag and no associated data. This is CryptoKit's `AES.GCM.SealedBox(combined:)`, and Java's `AES/GCM/NoPadding` output with the nonce in front. Inside is UTF-8 JSON with one-letter keys: `i` the message id, `t` the title, `b` the body, and when present `r` the route, `c` the action set and `a` the answer token. `SealedMessage` in `@shivaedev/push/wire.ts` describes it.

A decoder on the phone side can check itself against this fixed example. The device key `AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=` (the bytes 0 to 31) and the nonce `oKGio6Slpqeoqaqr` (the bytes 0xA0 to 0xAB) seal the plaintext

```text
{"b":"The fern needs water","i":"00000000-0000-4000-8000-000000000000","r":"/notes/fern","t":"Water the plants"}
```

into

```text
oKGio6SlpqeoqaqrnToeD3/pVtcHReG2dRTgsBXJPWOywCMY+XwEql3CVzvwRnfPnxJjDW+xNPg5Sq7Ndyt2ZVrgKk5sbjtulEC1gISMtV8Ah8jChsDFOqCgo86oeITCoLP3WMJXSriLuBr1++FZi3fG6rvut2c+8fvPVV80fEUN+cWka+v59nXBLvc=
```

### What the providers receive

APNs receives `POST /3/device/<token>` with `apns-push-type: alert`, `apns-topic` set to `APNS_TOPIC`, `apns-priority: 10`, `apns-collapse-id` when the message has one, and the body `{ "aps": { "alert": { "title", "body" }, "mutable-content": 1, "sound": "default" }, "s": "<sealed>" }`, where the alert is the placeholder. FCM receives `POST /v1/projects/<project_id>/messages:send` with `{ "message": { "token", "data": { "s": "<sealed>", "pt": "<placeholder title>", "pb": "<placeholder body>" }, "android": { "priority": "high" } } }`.

APNs answering 410, or 400 with `BadDeviceToken` or `DeviceTokenNotForTopic`, and FCM answering 404, or 400 with a field violation on `message.token`, forget the device without a retry. APNs or FCM answering 503 retries through the job queue, as do 429, other 5xx answers and a failed connection, and FCM's 429 with `Retry-After` defers the delivery until that time. APNs answering 403 and FCM answering 401 or 403 retry too, because an operator can put the credentials right, and the next attempt signs a new provider token or asks for a new access token. Any other refusal fails the delivery for good with the provider's status and reason, such as `APNs refused the notification: 400 BadCollapseId`.

### Install

```sh
pnpm add @shivaedev/push effect
```

The package also uses `@shivaedev/jobs`, `@shivaedev/sql`, `@shivaedev/http`, `@shivaedev/errors` and `@shivaedev/environment`, and an application provides PostgreSQL through `@effect/sql-pg` as for any Platform host. Web push is not part of it.
