import { Effect, Queue, Schema } from "effect";
import { PushRegistration } from "@shivaedev/push/wire.ts";
import { registerListener } from "#client/adapters/phoneCalls.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { PushFailed } from "#client/PushFailed.ts";
import { type KeptPush, PushPlugins } from "#client/parts/PushPlugins.ts";

const ANSWER_LIMIT = "10 seconds";

const decodeRegistration = Schema.decodeUnknownEffect(PushRegistration);

function call<A>(message: string, run: () => Promise<A>) {
	return Effect.tryPromise({ catch: (cause) => new PushFailed({ cause, message }), try: run });
}

function answer<A>(message: string, run: () => Promise<A>) {
	return call(message, run).pipe(Effect.timeoutOrElse({ duration: ANSWER_LIMIT, orElse: () => Effect.fail(new PushFailed({ message })) }));
}

export type TokenNews = { readonly token: string } | { readonly failed: PushFailed };

export const phonePush = Effect.gen(function* () {
	const { platform } = yield* PhonePlugins;
	const { kept, notifications } = yield* PushPlugins;
	const system = platform.getPlatform() === "ios" ? "ios" : "android";
	return {
		// The person takes as long as they want over the phone's question, so it has no limit.
		ask: Effect.map(
			call("The phone did not ask whether the app may send notifications", () => notifications.requestPermissions()),
			({ receive }) => receive === "granted",
		),
		makeKey: answer("The phone did not keep a key for the app's notifications", () => kept.make()),
		// The phone says its token after each call of register and whenever it changes. An iPhone keeps none for a listener that comes later, so
		// both stand before the first call.
		news: Effect.gen(function* () {
			const news = yield* Queue.unbounded<TokenNews>();
			yield* registerListener(() => notifications.addListener("registration", ({ value }) => void Queue.offerUnsafe(news, { token: value })));
			yield* registerListener(() =>
				notifications.addListener(
					"registrationError",
					({ error }) =>
						void Queue.offerUnsafe(news, { failed: new PushFailed({ message: `The phone got no address for notifications: ${error}` }) }),
				),
			);
			return news;
		}).pipe(Effect.mapError((cause) => new PushFailed({ cause, message: "The phone does not say its address for notifications" }))),
		permission: Effect.map(
			answer("The phone did not say whether the app may send notifications", () => notifications.checkPermissions()),
			({ receive }) => receive,
		),
		readKey: answer("The phone did not say whether it has a key for the app's notifications", () => kept.read()),
		register: answer("The phone did not ask for an address for notifications", () => notifications.register()),
		registration: ({ apns, key }: KeptPush, token: string) =>
			decodeRegistration({ key, platform: system, token, ...(system === "ios" ? { apns } : {}) }).pipe(
				Effect.mapError((cause) => new PushFailed({ cause, message: "The phone gave no usable address for notifications" })),
			),
	};
});
