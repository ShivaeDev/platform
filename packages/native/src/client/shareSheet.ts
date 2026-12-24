import { Effect } from "effect";
import { call } from "#client/adapters/phoneCalls.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { giveSheet, NO_SHEET } from "#client/share.ts";
import { NATIVE_PAGE } from "#nativePage.ts";

// Android's WebView has no navigator.share. A page that came as an update may run in a build whose plugin has no sheet yet either.
export const shareSheet = Effect.gen(function* () {
	const { page, platform } = yield* PhonePlugins;
	const plugin = platform.PluginHeaders?.find(({ name }) => name === NATIVE_PAGE);
	if (platform.getPlatform() === "android" && plugin?.methods.some(({ name }) => name === "share") === true) {
		yield* giveSheet(({ text, title, url }) =>
			call(NO_SHEET, () => page.share({ text: [text, url].filter((each) => each !== undefined).join("\n"), title })),
		);
	}
});
