import { Effect } from "effect";
import { PhonePlugins } from "#client/PhonePlugins.ts";

// From iOS 26 on an iPhone draws the bar's glass and its other tabs in the phone's own theme, and the plugin cannot change that, so the
// generated project gives the bar the page's theme once the bar exists. A project generated before it could does not know the call.
export const barTheme = Effect.fnUntraced(function* (dark: boolean) {
	const { page, platform } = yield* PhonePlugins;
	if (platform.getPlatform() !== "ios") {
		return;
	}
	yield* Effect.tryPromise(() => page.tabBarTheme({ dark })).pipe(
		Effect.timeout("5 seconds"),
		Effect.catch((cause) => Effect.logDebug("The phone's tab bar keeps the phone's theme", cause)),
	);
});
