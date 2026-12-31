import type { NativePush } from "@shivaedev/native/client/parts/PushPlugins.ts";
import { NATIVE_PUSH } from "@shivaedev/native/nativePush.ts";

// The phone's own settings for the app's notifications. A store build from before the app could open them has a plugin without those calls.
export function fakePhoneSettings(opens: boolean) {
	let listed: readonly string[] = [];
	let opened = 0;
	const calls: Pick<NativePush, "list" | "openSettings"> = {
		list: ({ kinds }) => {
			listed = kinds.map(({ label }) => label);
			return Promise.resolve();
		},
		openSettings: () => {
			opened += 1;
			return Promise.resolve();
		},
	};
	return {
		calls,
		seen: {
			kindsInSettings: (): readonly string[] => listed,
			plugin: { methods: ["make", "read", ...(opens ? Object.keys(calls) : [])], name: NATIVE_PUSH },
			settingsOpened: () => opened,
		},
	};
}
