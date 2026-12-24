# @shivaedev/webhooks

Receives signed webhooks and turns each one into jobs, once. A sender may repeat a delivery or send it twice at the same moment; the route checks the signature, remembers the delivery and queues its work in one database transaction.

```ts
import { Config, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { makePgBoss } from "@shivaedev/jobs/server/service.ts";
import { githubSource } from "@shivaedev/webhooks/server/github.ts";
import { webhookEvent, webhookJob } from "@shivaedev/webhooks/server/registration.ts";
import { webhookRoute } from "@shivaedev/webhooks/server/route.ts";

const Jobs = makePgBoss("app/IssueJobs");
const IndexIssue = defineQueue({ name: "index-issue", schema: Schema.Struct({ number: Schema.Number }) });

const IssueEvent = Schema.Struct({ issue: Schema.Struct({ number: Schema.Number }) });

export const webhooks = webhookRoute({
	basePath: "/webhooks",
	jobs: Jobs,
	sources: {
		github: githubSource({
			key: Config.Redacted("GITHUB_WEBHOOK_SECRET"),
			events: {
				issues: webhookEvent(IssueEvent, ({ issue }) => [webhookJob(IndexIssue, { number: issue.number })]),
			},
		}),
	},
});
```

This answers `POST /webhooks/github`. `issues` is GitHub's name for the event, and the Schema names only the fields you use. The work itself is an ordinary [job](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#readme).

## Add it to the app

1. Return the route in the `routes` of the [web options](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app), and add the job to the app's workers, as step 3 shows. The jobs have to be in the same database as the app's `SqlClient`.
2. Add `webhookReceipts()` to the migrations. It makes the table that remembers the deliveries:

   ```ts
   import { webhookReceipts } from "@shivaedev/webhooks/server/webhookReceipts.ts";

   export const components = [webhookReceipts()];
   ```

3. Let a worker delete old receipts, or the table grows forever:

   ```ts
   import { webhookReceiptRetention } from "@shivaedev/webhooks/server/receiptRetention.ts";

   export const worker = jobModule(Jobs.layer, {
   	jobs: [indexIssue, webhookReceiptRetention({ olderThan: "30 days" })],
   });
   ```

**A delivery whose receipt is gone counts as new.** So keep receipts longer than the sender may repeat a delivery, by itself or by hand.

A missing key stops the app at its start. If it should start without one, add the route only when the key is set.

## Decide what to do with a delivery

The function behind `webhookEvent` may return an Effect and use your services:

```ts
import { WebhookIgnored } from "@shivaedev/webhooks/server/WebhookIgnored.ts";

const issues = webhookEvent(IssueEvent, ({ issue }) =>
	Effect.gen(function* () {
		const settings = yield* Settings;
		if (!(yield* settings.isOn)) {
			return new WebhookIgnored({ reason: "Indexing is off" });
		}
		return [webhookJob(IndexIssue, { number: issue.number })];
	}),
);
```

| It returns       | The sender sees                                              |
| ---------------- | ------------------------------------------------------------ |
| jobs             | `queued`                                                     |
| `[]`             | `ignored`                                                    |
| `WebhookIgnored` | `ignored: Indexing is off`                                   |
| a failure        | 503. Nothing is remembered, so the sender can send it again. |

What it writes with your repositories is saved together with the receipt and the jobs, or not at all. Keep it short and leave calls to other services to the job, because the sender is waiting and the transaction is open.

**An ignored delivery is remembered too.** Sending it again after you turned the setting on, or after you added a missing event, does nothing, and the answer is `already received`.

Its second argument is the delivery, with the sender's `id` for it.

## When a delivery fails

The answer is plain text that the sender shows in its delivery log. `401` means that the signature is wrong, nearly always because of the key. `400` means that the body does not fit your Schema, and `503` that your function, the database or the queue failed. The app then logs `Webhook receipt failed` with the `webhook.source`, the `webhook.delivery`, which is the id in the sender's delivery log, and an `errorTag`. It logs nothing else about the error, because its text could contain the payload.

GitHub does not repeat a failed delivery by itself. [Send it again](https://docs.github.com/en/webhooks/testing-and-troubleshooting-webhooks/redelivering-webhooks) from the webhook's settings within three days.

## Receive from somebody else

Give the source a `strategy`: how to check the signature, and which headers hold the delivery's id and event.

```ts
import { Mac } from "effect/crypto";
import * as Base64 from "effect/encoding/Base64";
import type { WebhookSource, WebhookStrategy } from "@shivaedev/webhooks/server/registration.ts";
import { WebhookUnauthorized } from "@shivaedev/webhooks/server/WebhookUnauthorized.ts";

const shopStrategy: WebhookStrategy<Mac.Mac> = {
	delivery: (headers) => ({ id: headers["x-shop-delivery"], event: headers["x-shop-event"] }),
	verify: (body, headers, key) =>
		Effect.gen(function* () {
			const mac = yield* Mac.Mac;
			const secret = yield* Mac.key(Mac.hmacSha256, new TextEncoder().encode(Redacted.value(key)));
			const signature = yield* Effect.fromResult(Base64.decode(headers["x-shop-signature"] ?? ""));
			if (!(yield* mac.verify(secret, signature, body))) {
				yield* new WebhookUnauthorized();
			}
		}).pipe(Effect.mapError(() => new WebhookUnauthorized())),
};

export const shop: WebhookSource<Mac.Mac> = {
	key: Config.Redacted("SHOP_WEBHOOK_SECRET"),
	strategy: shopStrategy,
	events: { order: webhookEvent(OrderEvent, ({ id }) => [webhookJob(SendReceipt, { orderId: id })]) },
};
```

Compare signatures with `mac.verify` and not with `===`, which tells an attacker by its timing how much was right.

When the sender signs a time as well, refuse a delivery that is more than a few minutes old. When it sends no id, build one from what is signed, such as the time and the signature.

## What is stored

A receipt holds the source, the sender's id, the event, the time and the ids of the jobs. The body is not stored and not logged. What you put into a job stays in the database as long as the job does, so pass an id where you can.

To keep the receipts out of your own tables, name a schema in the registration that lists their table, once for the table and once for the route and the retention. Receipts do not move there by themselves, and without them old deliveries count as new.

```ts
import { WebhookReceiptsSchema } from "@shivaedev/webhooks/server/WebhookReceiptsSchema.ts";

const schema = "webhooks";

export const inbox = {
	migrations: { components: [webhookReceipts({ schema })], loader: Effect.succeed([]) },
	services: Layer.succeed(WebhookReceiptsSchema, schema),
} satisfies AppModule;
```

## Test it

[`deliverWebhook`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/src/webhooks/deliver.ts) signs a body as the sender does and posts it to your running app:

```ts
import { FetchHttpClient } from "effect/http";
import { deliverWebhook } from "@shivaedev/test-kits/webhooks/deliver.ts";

const response = yield* deliverWebhook({
	url: `${appUrl}/webhooks/github`,
	source: sources.github,
	body: JSON.stringify({ issue: { number: 42 } }),
	headers: { "x-github-delivery": "delivery-1", "x-github-event": "issues" },
}).pipe(Effect.provide(FetchHttpClient.layer));
```

For another sender, pass `sign`, a function from the body and the key to the headers.

## Install

An application on `@shivaedev/platform` already has it. A library adds it with:

```sh
pnpm add @shivaedev/webhooks effect
```
