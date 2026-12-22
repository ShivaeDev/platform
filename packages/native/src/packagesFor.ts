import type { NativeApp } from "#NativeApp.ts";
import packageInfo from "#package.json" with { type: "json" };
import { partsOf } from "#projects/partsOf.ts";
import { PLATFORMS, type Platform } from "#projects/platform.ts";

export const COMMAND_LINE = "@capacitor/cli";

// What an application lists for its phone app beside Capacitor's command line, which is a development dependency: what every app needs, the
// runtime of each platform and the plugin of each declared part.
export function packagesFor(app: NativeApp, platforms: readonly Platform[]): readonly string[] {
	const skipped = new Set([
		COMMAND_LINE,
		...PLATFORMS.filter((platform) => !platforms.includes(platform)).map((platform) => `@capacitor/${platform}`),
	]);
	const every = packageInfo.companions["./defineNativeApp.ts"].filter((name) => !skipped.has(name));
	return [...every, ...partsOf(app).flatMap((part) => part.plugins ?? [])];
}
