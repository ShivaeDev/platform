import { KeychainAccess } from "@aparajita/capacitor-secure-storage";
import { SystemBarsStyle } from "@capacitor/core";
import { type Duration, Effect } from "effect";
import { NativeFailed } from "#client/NativeFailed.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";

const ANSWER_LIMIT = "10 seconds";

interface Registered {
	readonly remove: () => Promise<void>;
}

export function call<A>(message: string, run: () => Promise<A>) {
	return Effect.tryPromise({ catch: (cause) => new NativeFailed({ cause, message }), try: run });
}

// A plugin that is broken on this phone may stay silent, and waiting for it would leave the page blank for good.
export function answered(message: string, duration: Duration.Input = ANSWER_LIMIT) {
	return <A, E, R>(asked: Effect.Effect<A, E, R>) =>
		asked.pipe(
			Effect.mapError((cause) => new NativeFailed({ cause, message })),
			Effect.timeoutOrElse({ duration, orElse: () => Effect.fail(new NativeFailed({ message })) }),
		);
}

export function answer<A>(message: string, run: () => Promise<A>, duration?: Duration.Input) {
	return Effect.tryPromise({ catch: (cause) => cause, try: run }).pipe(answered(message, duration));
}

function remove(registered: Registered) {
	registered.remove().catch(() => undefined);
}

// The plugin may confirm a listener after the scope closed, and then the listener goes as soon as it exists.
export const registerListener = Effect.fnUntraced(function* (register: () => Promise<Registered>) {
	let closed = false;
	let registered: Registered | undefined;
	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			closed = true;
			if (registered !== undefined) {
				remove(registered);
			}
		}),
	);
	yield* Effect.tryPromise(async () => {
		registered = await register();
		if (closed) {
			remove(registered);
		}
	});
});

export const listen = Effect.fnUntraced(function* (register: (plugins: PhonePlugins) => Promise<Registered>) {
	const plugins = yield* PhonePlugins;
	yield* registerListener(() => register(plugins)).pipe(answered("The phone's App plugin did not answer"));
});

export const launchLink = Effect.gen(function* () {
	const { app } = yield* PhonePlugins;
	const launch = yield* answer("The phone's App plugin did not say which link opened the app", () => app.getLaunchUrl());
	return launch?.url;
});

export const installedBuild = Effect.gen(function* () {
	const { app, platform } = yield* PhonePlugins;
	const { build } = yield* answer("The phone did not say which build of the app it runs", () => app.getInfo());
	return { number: Number(build), system: platform.getPlatform() === "ios" ? "ios" : "android" } as const;
});

export const leaveApp = Effect.gen(function* () {
	const { app } = yield* PhonePlugins;
	yield* Effect.tryPromise(() => app.minimizeApp());
}).pipe(Effect.catchCause((cause) => Effect.logWarning("The phone did not leave the app", cause)));

export interface PageLook {
	readonly background: string;
	readonly dark: boolean;
}

export const showAround = Effect.fnUntraced(
	function* ({ background, dark }: PageLook) {
		const { bars, page, platform } = yield* PhonePlugins;
		yield* Effect.tryPromise(() =>
			platform.getPlatform() === "android"
				? page.show({ background, dark })
				: bars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }),
		);
	},
	Effect.catchCause((cause) => Effect.logWarning("The phone's system bars did not take the page's theme", cause)),
);

export const secureValue = Effect.fnUntraced(function* (key: string) {
	const { storage } = yield* PhonePlugins;
	return {
		clear: Effect.tryPromise(() => storage.remove(key, false)).pipe(Effect.asVoid),
		read: Effect.tryPromise(() => storage.get(key, false, false)).pipe(Effect.map((value) => (typeof value === "string" ? value : null))),
		write: (value: string) =>
			Effect.tryPromise(() => storage.set(key, value, false, false, KeychainAccess.whenUnlockedThisDeviceOnly)).pipe(Effect.asVoid),
	};
});
