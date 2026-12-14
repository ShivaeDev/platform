import { Effect } from "effect";
import { PhonePlugins } from "#client/PhonePlugins.ts";

export const INSTALLED = "@shivaedev/native/installed";

// The Keychain of an iPhone outlives the app and the page's own storage does not, so a page without the mark belongs to a new install.
export const onFirstStart = Effect.fnUntraced(function* <E>(forget: Effect.Effect<void, E>) {
	const { platform } = yield* PhonePlugins;
	if (platform.getPlatform() === "ios" && window.localStorage.getItem(INSTALLED) === null) {
		yield* forget;
		window.localStorage.setItem(INSTALLED, "true");
	}
});
