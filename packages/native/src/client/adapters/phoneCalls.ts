import { KeychainAccess } from "@aparajita/capacitor-secure-storage";
import { SystemBarsStyle } from "@capacitor/core";
import { Effect } from "effect";
import { NativeStartFailed } from "#client/NativeStartFailed.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";

const START_LIMIT = "10 seconds";

interface Registered {
	readonly remove: () => Promise<void>;
}

// A call the start waits for. A plugin that is broken on this phone may stay silent, and waiting for it would leave the page blank for good.
export function startCall(message: string) {
	return <A, E, R>(call: Effect.Effect<A, E, R>) =>
		call.pipe(
			Effect.mapError((cause) => new NativeStartFailed({ cause, message })),
			Effect.timeoutOrElse({ duration: START_LIMIT, orElse: () => Effect.fail(new NativeStartFailed({ message })) }),
		);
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
	yield* registerListener(() => register(plugins)).pipe(startCall("The phone's App plugin did not answer"));
});

export const launchLink = Effect.gen(function* () {
	const { app } = yield* PhonePlugins;
	const launch = yield* Effect.tryPromise(() => app.getLaunchUrl()).pipe(startCall("The phone's App plugin did not say which link opened the app"));
	return launch?.url;
});

export const leaveApp = Effect.gen(function* () {
	const { app } = yield* PhonePlugins;
	yield* Effect.tryPromise(() => app.minimizeApp());
}).pipe(Effect.catchCause((cause) => Effect.logWarning("The phone did not leave the app", cause)));

export const styleBars = Effect.fnUntraced(
	function* (theme: "dark" | "light") {
		const { bars } = yield* PhonePlugins;
		yield* Effect.tryPromise(() => bars.setStyle({ style: theme === "dark" ? SystemBarsStyle.Dark : SystemBarsStyle.Light }));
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
