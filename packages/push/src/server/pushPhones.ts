import { type DateTime, Effect, Layer, Queue, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64 from "effect/encoding/Base64";
import * as Hex from "effect/encoding/Hex";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { PushTransport } from "#server/PushTransport.ts";
import { type Phone, phoneTransport } from "#server/phoneTransport.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { unseal } from "#server/seal.ts";
import { ANSWER_PATH, AnswerReply, type PushRegistration, type Urgency } from "#wire.ts";

export interface ReceivedPush {
	readonly answer?: string;
	readonly body: string;
	readonly buttons?: readonly { readonly opens?: string; readonly reply?: string; readonly title: string }[];
	readonly chip?: string;
	readonly countdown?: DateTime.Utc;
	readonly from?: string;
	readonly id?: string;
	readonly key?: string;
	readonly kind?: string;
	readonly label?: string;
	readonly look?: { readonly name: string; readonly picture: string };
	readonly picture?: string;
	readonly progress?: number;
	readonly route?: string;
	readonly sentAt?: DateTime.Utc;
	readonly silent?: true;
	readonly sound?: string;
	readonly staysUntil?: DateTime.Utc;
	readonly title: string;
	readonly urgency?: Urgency;
}

export type AnsweredPush = { readonly body: string; readonly outcome: "replaced"; readonly title: string } | { readonly outcome: "gone" | "removed" };

export class UnknownPhone extends Schema.TaggedError<UnknownPhone>()("UnknownPhone", { name: Schema.String }) {
	override get message() {
		return `No phone named ${this.name} asked for push`;
	}
}

export class UnknownButton extends Schema.TaggedError<UnknownButton>()("UnknownButton", { title: Schema.String }) {
	override get message() {
		return `The notification has no button that says ${this.title}`;
	}
}

export class UnexpectedAnswer extends Schema.TaggedError<UnexpectedAnswer>()("UnexpectedAnswer", { status: Schema.Number }) {
	override get message() {
		return `The answer route answered ${this.status}, which no phone understands`;
	}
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

	return {
		allowsNoLiveActivities: Effect.fnUntraced(function* (name: string) {
			const found = yield* phone(name);
			if (found.registration.platform === "ios") {
				found.registration = { ...found.registration, starts: null };
			}
			return found.registration;
		}),
		answer: Effect.fnUntraced(function* (origin: string, push: ReceivedPush, title: string, text?: string) {
			const button = push.buttons?.findIndex((each) => each.title === title) ?? -1;
			if (button === -1) {
				return yield* new UnknownButton({ title });
			}
			const request = yield* HttpClientRequest.post(new URL(ANSWER_PATH, origin)).pipe(
				HttpClientRequest.bodyJson({ answer: push.answer ?? "", button, ...(text === undefined ? {} : { text }) }),
				Effect.orDie,
			);
			const response = yield* (yield* HttpClient.HttpClient).execute(request);
			return yield* HttpClientResponse.matchStatus({
				200: (answered) => Effect.flatMap(answered.json, decodeReply).pipe(Effect.map((reply): AnsweredPush => ({ ...reply, outcome: "replaced" }))),
				204: () => Effect.succeed<AnsweredPush>({ outcome: "removed" }),
				410: () => Effect.succeed<AnsweredPush>({ outcome: "gone" }),
				orElse: (other) => Effect.fail(new UnexpectedAnswer({ status: other.status })),
			})(response);
		}),
		askForPush: Effect.fnUntraced(function* (name: string, platform: "android" | "ios" = "ios", apns: "development" | "production" = "development") {
			const key = Base64.encode(yield* random.randomBytes(32));
			const token = Hex.encode(yield* random.randomBytes(32));
			const registration: PushRegistration =
				platform === "ios" ? { apns, key, platform, starts: Hex.encode(yield* random.randomBytes(32)), token } : { key, platform, token };
			phones.set(name, { arrivals: yield* Queue.unbounded<ReceivedPush>(), installed: true, received: [], registration, showing: [] });
			return registration;
		}),
		layer: Layer.effect(PushTransport, phoneTransport(phones)).pipe(Layer.provide(pushCrypto)),
		nextPush: (name: string) => Effect.flatMap(phone(name), ({ arrivals }) => Queue.take(arrivals)),
		open: (name: string, sealed: string) =>
			Effect.flatMap(phone(name), ({ registration }) => unseal(registration.key, sealed)).pipe(Effect.provideContext(crypto)),
		received: (name: string) => Effect.map(phone(name), ({ received }) => [...received]),
		registration: (name: string) => Effect.map(phone(name), ({ registration }) => registration),
		renewKey: Effect.fnUntraced(function* (name: string) {
			const found = yield* phone(name);
			found.registration = { ...found.registration, key: Base64.encode(yield* random.randomBytes(32)) };
			return found.registration;
		}),
		renewToken: Effect.fnUntraced(function* (name: string) {
			const found = yield* phone(name);
			found.registration = { ...found.registration, token: Hex.encode(yield* random.randomBytes(32)) };
			return found.registration;
		}),
		// What still stands on the phone: everything it received except what the app withdrew or what lasted too long.
		showing: (name: string) => Effect.map(phone(name), ({ showing }) => showing.map(({ push }) => push)),
		uninstall: (name: string) =>
			Effect.map(phone(name), (found) => {
				found.installed = false;
			}),
	};
});
