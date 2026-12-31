import { Effect, Queue, Schema } from "effect";
import { PushRegistration } from "@shivaedev/push/wire.ts";
import { answer, call, registerListener } from "#client/adapters/phoneCalls.ts";
import { NativeFailed } from "#client/NativeFailed.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { type KeptPush, PushPlugins } from "#client/parts/PushPlugins.ts";
import type { PhoneSettings } from "#client/phoneSettings.ts";
import { NATIVE_PUSH } from "#nativePush.ts";

const decodeRegistration = Schema.decodeUnknownEffect(PushRegistration);

export type TokenNews = { readonly token: string } | { readonly failed: NativeFailed };

export const phonePush = Effect.gen(function* () {
	const { platform } = yield* PhonePlugins;
	const { kept, notifications } = yield* PushPlugins;
	const system = platform.getPlatform() === "ios" ? "ios" : "android";
	const plugin = platform.PluginHeaders?.find(({ name }) => name === NATIVE_PUSH);
	const settings: PhoneSettings = {
		open: answer("The phone did not open the settings for the app's notifications", () => kept.openSettings()),
		...(system === "ios" ? {} : { listKinds: (kinds) => answer("The phone's settings did not take the kinds of news", () => kept.list({ kinds })) }),
	};
	return {
		allowsUnasked: system === "android",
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
						void Queue.offerUnsafe(news, { failed: new NativeFailed({ message: `The phone got no address for notifications: ${error}` }) }),
				),
			);
			return news;
		}).pipe(Effect.mapError((cause) => new NativeFailed({ cause, message: "The phone does not say its address for notifications" }))),
		permission: Effect.map(
			answer("The phone did not say whether the app may send notifications", () => notifications.checkPermissions()),
			({ receive }) => receive,
		),
		readKey: answer("The phone did not say whether it has a key for the app's notifications", () => kept.read()),
		register: answer("The phone did not ask for an address for notifications", () => notifications.register()),
		registration: ({ apns, key, starts }: KeptPush, token: string) =>
			decodeRegistration({ key, platform: system, token, ...(system === "ios" ? { apns, ...(starts === undefined ? {} : { starts }) } : {}) }).pipe(
				Effect.mapError((cause) => new NativeFailed({ cause, message: "The phone gave no usable address for notifications" })),
			),
		settings: plugin?.methods.some(({ name }) => name === "openSettings") === true ? settings : undefined,
	};
});
