import { Effect, Fiber, Schema } from "effect";
import { TestClock } from "effect/testing";
import type { FakeHttpReply } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { ApnsAnswer } from "#test/fakeApns.ts";
import { readJwt } from "#test/providerKeys.ts";
import type { PushEngine } from "#test/pushEngine.ts";

const decodeGrant = Schema.decodeUnknownSync(
	Schema.Struct({ assertion: Schema.String, grantType: Schema.String }).pipe(Schema.encodeKeys({ grantType: "grant_type" })),
);

export function providerVerbs<E, R>(engine: PushEngine, tell: (line: string) => void, deliver: Effect.Effect<void, E, R>) {
	const { production, sandbox } = engine.apns;
	const appleAnswers = Effect.fnUntraced(function* (phone: string, next: readonly ApnsAnswer[]) {
		const { token } = yield* engine.phones.registration(phone);
		yield* Effect.all([production.answers(token, next), sandbox.answers(token, next)], { discard: true });
	});
	return {
		appleAnswers: (phone: string, status: number, reason: string, times = 1) => {
			tell(`Apple will answer ${status} ${reason} for ${phone}${times === 1 ? "" : ` ${times} times`}`);
			return appleAnswers(
				phone,
				Array.from({ length: times }, () => ({ kind: "answer", reason, status })),
			);
		},
		appleClosesTheStream: (phone: string) => {
			tell(`Apple will close the stream of the next notification for ${phone} before it answers`);
			return appleAnswers(phone, [{ kind: "close" }]);
		},
		appleRefusesChannels: (reason: string) => {
			tell(`Apple gives the app no channel: ${reason}`);
			return sandbox.answers("/1/apps/com.example.notes/channels", [{ kind: "answer", reason, status: 400 }]);
		},
		appleRequests: (phone: string) =>
			Effect.gen(function* () {
				const { token } = yield* engine.phones.registration(phone);
				const requests = [
					...(yield* production.requests()).map((request) => ({ ...request, host: "production" })),
					...(yield* sandbox.requests()).map((request) => ({ ...request, host: "sandbox" })),
				];
				return requests.filter((request) => request.token === token);
			}),
		// What Apple was asked to keep in sight on iPhones and to take away again, in the order of the requests.
		appleStanding: () =>
			Effect.map(sandbox.requests(), (requests) =>
				requests
					.filter(({ headers, path }) => path.endsWith("/channels") || headers["apns-push-type"] === "liveactivity")
					.map(({ body, headers, method, path, sealed }) => ({ asks: `${method} ${path}`, body, headers, sealed })),
			),
		appleStartsNothing: (phone: string, status: number, reason: string) =>
			Effect.gen(function* () {
				tell(`Apple will answer ${status} ${reason} when something is to stand on ${phone}`);
				const registration = yield* engine.phones.registration(phone);
				yield* sandbox.answers(registration.platform === "ios" ? (registration.starts ?? "") : "", [{ kind: "answer", reason, status }]);
			}),
		appleToken: (authorization: string | undefined) => readJwt((authorization ?? "").replace(/^bearer /u, ""), engine.keys.apnsPublicKey),
		deliverWhileAppleHangs: (phone: string) =>
			Effect.gen(function* () {
				tell(`the delivery worker runs while Apple never answers for ${phone}, until the request times out`);
				yield* appleAnswers(phone, [{ kind: "hold" }]);
				const delivering = yield* Effect.forkChild(deliver);
				yield* sandbox.nextHeld;
				yield* TestClock.adjust("10 seconds");
				yield* Fiber.join(delivering);
			}),
		googleAnswers: (phone: string, reply: FakeHttpReply) =>
			Effect.gen(function* () {
				tell(`Google will answer ${reply.status} for ${phone}`);
				const { token } = yield* engine.phones.registration(phone);
				yield* engine.fcm.answers(token, [reply]);
			}),
		googleGrants: () =>
			Effect.map(engine.fcm.grants(), (grants) =>
				grants.map((body) => {
					const { assertion, grantType } = decodeGrant(Object.fromEntries(new URLSearchParams(body)));
					return { assertion: readJwt(assertion, engine.keys.googlePublicKey), grantType };
				}),
			),
		googleRefusesTheNextGrant: () => {
			tell("Google will refuse the service account's next grant");
			return engine.fcm.refuseNextGrant();
		},
		googleRequests: (phone: string) =>
			Effect.gen(function* () {
				const { token } = yield* engine.phones.registration(phone);
				return (yield* engine.fcm.requests()).filter(({ message }) => message.token === token);
			}),
	};
}
