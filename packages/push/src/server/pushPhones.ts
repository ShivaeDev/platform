import { Effect, Layer, Queue, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64 from "effect/encoding/Base64";
import * as Hex from "effect/encoding/Hex";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { type PushDelivery, PushTransport } from "#server/PushTransport.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { unseal } from "#server/seal.ts";
import { ANSWER_PATH, AnswerReply, type PushRegistration } from "#wire.ts";

export interface ReceivedPush {
	readonly actions?: string;
	readonly answer?: string;
	readonly body: string;
	readonly id?: string;
	readonly route?: string;
	readonly title: string;
}

export type AnsweredPush = { readonly body: string; readonly outcome: "replaced"; readonly title: string } | { readonly outcome: "gone" | "removed" };

export class UnknownPhone extends Schema.TaggedError<UnknownPhone>()("UnknownPhone", { name: Schema.String }) {
	override get message() {
		return `No phone named ${this.name} asked for push`;
	}
}

export class UnexpectedAnswer extends Schema.TaggedError<UnexpectedAnswer>()("UnexpectedAnswer", { status: Schema.Number }) {
	override get message() {
		return `The answer route answered ${this.status}, which no phone understands`;
	}
}

interface Phone {
	readonly arrivals: Queue.Queue<ReceivedPush>;
	installed: boolean;
	readonly received: ReceivedPush[];
	readonly registration: PushRegistration;
}

const decodeReply = Schema.decodeUnknownEffect(AnswerReply);

// Phones that stand in for APNs and FCM in an app's stories: each one makes its own device key, opens what reaches it with that key, and
// shows the placeholder when the seal does not open, as the phone side does.
export const pushPhones = Effect.fnUntraced(function* () {
	const phones = new Map<string, Phone>();
	const crypto = yield* Layer.build(pushCrypto);
	const random = yield* SecureRandom.SecureRandom.pipe(Effect.provideContext(crypto));

	function phone(name: string) {
		const found = phones.get(name);
		return found === undefined ? Effect.fail(new UnknownPhone({ name })) : Effect.succeed(found);
	}

	const open = Effect.fnUntraced(function* (registration: PushRegistration, sealed: string) {
		return yield* unseal(registration.key, sealed).pipe(Effect.provideContext(crypto));
	});

	function deliver({ device, placeholder, sealed }: PushDelivery) {
		return Effect.gen(function* () {
			const target = [...phones.values()].find(({ registration }) => registration.token === device.token);
			if (target === undefined || !target.installed) {
				return "gone" as const;
			}
			const shown: ReceivedPush = yield* open(target.registration, sealed).pipe(
				Effect.map(({ a, b, c, i, r, t }) => ({
					body: b,
					id: i,
					title: t,
					...(r === undefined ? {} : { route: r }),
					...(c === undefined ? {} : { actions: c }),
					...(a === undefined ? {} : { answer: a }),
				})),
				Effect.catchTag("UnreadableSeal", () => Effect.succeed({ body: placeholder.body, title: placeholder.title })),
			);
			target.received.push(shown);
			yield* Queue.offer(target.arrivals, shown);
			return "delivered" as const;
		});
	}

	return {
		/** Taps an action button the way the phone does in the background, posting the message's answer token to the app's origin. */
		answer: Effect.fnUntraced(function* (origin: string, push: ReceivedPush, action: string) {
			const request = yield* HttpClientRequest.post(new URL(ANSWER_PATH, origin)).pipe(
				HttpClientRequest.bodyJson({ action, answer: push.answer ?? "" }),
				Effect.orDie,
			);
			const response = yield* (yield* HttpClient.HttpClient).execute(request);
			return yield* HttpClientResponse.matchStatus({
				200: (answered) =>
					Effect.flatMap(answered.json, decodeReply).pipe(Effect.map(({ body, title }): AnsweredPush => ({ body, outcome: "replaced", title }))),
				204: () => Effect.succeed<AnsweredPush>({ outcome: "removed" }),
				410: () => Effect.succeed<AnsweredPush>({ outcome: "gone" }),
				orElse: (other) => Effect.fail(new UnexpectedAnswer({ status: other.status })),
			})(response);
		}),
		/** The registration a phone sends after its person allowed notifications; the app registers it like one from a real phone. */
		askForPush: Effect.fnUntraced(function* (name: string, platform: "android" | "ios" = "ios", apns: "development" | "production" = "development") {
			const key = Base64.encode(yield* random.randomBytes(32));
			const token = Hex.encode(yield* random.randomBytes(32));
			const registration: PushRegistration = platform === "ios" ? { apns, key, platform, token } : { key, platform, token };
			phones.set(name, { arrivals: yield* Queue.unbounded<ReceivedPush>(), installed: true, received: [], registration });
			return registration;
		}),
		layer: Layer.succeed(PushTransport, { deliver }),
		/** Waits for the next notification that reaches the phone. */
		nextPush: (name: string) => Effect.flatMap(phone(name), ({ arrivals }) => Queue.take(arrivals)),
		/** Opens a sealed text with the phone's device key, as its notification extension or messaging service does. */
		open: (name: string, sealed: string) => Effect.flatMap(phone(name), ({ registration }) => open(registration, sealed)),
		received: (name: string) => Effect.map(phone(name), ({ received }) => [...received]),
		registration: (name: string) => Effect.map(phone(name), ({ registration }) => registration),
		/** The app is removed from the phone, so the provider answers that its token is gone. */
		uninstall: (name: string) =>
			Effect.map(phone(name), (found) => {
				found.installed = false;
			}),
	};
});
