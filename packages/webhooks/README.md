# @shivaedev/webhooks

Receives signed webhooks and turns each one into jobs, once. A sender may repeat a delivery or send it twice at the same moment; the route checks the signature, remembers the delivery and queues its work in one database transaction.

```ts
import { Config, Schema } from "effect";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { githubSource } from "@shivaedev/webhooks/server/github.ts";
import { webhookEvent } from "@shivaedev/webhooks/server/registration.ts";
import { webhookRoute } from "@shivaedev/webhooks/server/route.ts";

const IndexIssue = defineQueue({ name: "index-issue", schema: Schema.Struct({ number: Schema.Number }) });

const IssueEvent = Schema.Struct({ issue: Schema.Struct({ number: Schema.Number }) });

export const webhooks = webhookRoute({
	basePath: "/webhooks",
	sources: {
		github: githubSource({
			key: Config.Redacted("GITHUB_WEBHOOK_SECRET"),
			events: {
				issues: webhookEvent(IssueEvent, ({ issue }) => [IndexIssue.enqueue({ number: issue.number })]),
			},
		}),
	},
});
```

This answers `POST /webhooks/github`. `issues` is GitHub's name for the event, and the Schema names only the fields you use. The work itself is an ordinary [job](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#readme).

## Add it to the app

1. Return the route in the `routes` of the [web options](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app), and list the job's handler under [`jobs`](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#connect-the-jobs-to-the-app).
2. Add `webhookReceipts()` to the migrations of a module. It makes the table that remembers the deliveries:

   ```ts
   import type { AppModule } from "@shivaedev/server/AppModule.ts";
   import { migrationsIn } from "@shivaedev/server/migrationsIn.ts";
   import { webhookReceipts } from "@shivaedev/webhooks/server/webhookReceipts.ts";

   export const issuesRegistration = {
   	jobs: [indexIssue],
   	migrations: { ...migrationsIn(import.meta.dirname), components: [webhookReceipts()] },
   } satisfies AppModule;
   ```

A missing key stops the app at its start. If it should start without one, add the route only when the key is set.

A delivery is remembered for 30 days. Sent again after that, it counts as new.

To keep the receipts out of your own tables, pass `webhookReceipts({ schema: "webhooks" })` and provide the same name in the `services` of that module, with `Layer.succeed(WebhookReceiptsSchema, "webhooks")` from `@shivaedev/webhooks/server/WebhookReceiptsSchema.ts`. The route finds the table only through that second one.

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
		return [IndexIssue.enqueue({ number: issue.number })];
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

**What you put into a job stays in the database as long as the job does,** while the body itself is never stored or logged. So pass an id where you can.

## When a delivery fails

The sender shows the answer in its delivery log. `401` means that the signature is wrong, nearly always because of the key. `400` means that the body does not fit your Schema, and `503` that your function, the database or the queue failed. The app then logs `Webhook receipt failed` with the sender's id for the delivery and an `errorTag`. It leaves the error's text out, because that could contain the payload.

**GitHub does not repeat a failed delivery by itself.** [Send it again](https://docs.github.com/en/webhooks/testing-and-troubleshooting-webhooks/redelivering-webhooks) from the webhook's settings within three days.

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
	events: { order: webhookEvent(OrderEvent, ({ id }) => [SendReceipt.enqueue({ orderId: id })]) },
};
```

Compare signatures with `mac.verify` and not with `===`, which tells an attacker by its timing how much was right.

When the sender signs a time as well, refuse a delivery that is more than a few minutes old. When it sends no id, build one from what is signed, such as the time and the signature.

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
