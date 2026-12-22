import { ImpactStyle } from "@capacitor/haptics";
import { Effect, Layer } from "effect";
import { HapticsPlugin } from "@shivaedev/native/client/parts/HapticsPlugin.ts";

// The phone's haptics. Give it to installedPhone as one of its parts. Like the plugin, it taps heavily when it is given no style.
export function fakeHaptics() {
	const taps: ImpactStyle[] = [];
	let broken = false;
	return {
		breaks: () =>
			Effect.sync(() => {
				broken = true;
			}),
		layer: () =>
			Layer.succeed(HapticsPlugin, {
				impact: ({ style } = { style: ImpactStyle.Heavy }) => {
					if (broken) {
						return Promise.reject(new Error('"Haptics" plugin is not implemented on this phone'));
					}
					taps.push(style);
					return Promise.resolve();
				},
			}),
		taps: (): readonly string[] => [...taps],
	};
}
