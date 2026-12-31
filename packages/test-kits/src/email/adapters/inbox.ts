import { ConfigProvider, Effect, Layer, Queue, Schema } from "effect";
import { Email } from "@shivaedev/email/Email.ts";
import { resendMailerLayer } from "@shivaedev/email/server/adapters/resendMailerLayer.ts";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";

export interface ReceivedEmail extends Email {
	readonly idempotencyKey: string | undefined;
}

// The Resend SDK renames this one field on the wire.
const ResendEmail = Email.pipe(Schema.encodeKeys({ replyTo: "reply_to" }));

export const inbox = Effect.fnUntraced(function* () {
	const arrivals = yield* Queue.unbounded<ReceivedEmail>();
	const emails: ReceivedEmail[] = [];
	const decode = Schema.decodeUnknownSync(Schema.fromJsonString(ResendEmail));
	const endpoint = yield* fakeHttpService({
		routes: {
			send: {
				method: "POST",
				path: "/emails",
				reply: (request) => {
					const email = { ...decode(request.body.toString()), idempotencyKey: request.headers["idempotency-key"]?.toString() };
					emails.push(email);
					Queue.offerUnsafe(arrivals, email);
					return { body: { id: `email-${emails.length}` } };
				},
			},
		},
	});
	yield* routeOutbound({ "api.resend.com": endpoint.url });
	return {
		emails: () => Effect.sync(() => [...emails]),
		endpoint,
		mailerLayer: resendMailerLayer().pipe(
			Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ "RESEND_API_KEY": "re_story" }))),
			Layer.orDie,
		),
		nextEmail: Queue.take(arrivals).pipe(Effect.timeout("10 seconds")),
	};
});
