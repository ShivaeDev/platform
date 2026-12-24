import { Effect } from "effect";
import { backGesture } from "#client/adapters/backGesture.ts";
import { openLinks } from "#client/adapters/openLinks.ts";
import { resumeEvents } from "#client/adapters/resumeEvents.ts";
import { shareSheet } from "#client/adapters/shareSheet.ts";
import { themedBars } from "#client/adapters/themedBars.ts";
import { NativeFailed } from "#client/NativeFailed.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import type { NativeApp } from "#NativeApp.ts";

// What every installed page needs from the phone, whatever client it runs: this module and what it imports know the phone's plugins and
// the declaration, and nothing of contracts, sessions or React.
export const openShell = Effect.fn("Native.openShell")(function* (app: NativeApp) {
	const { platform } = yield* PhonePlugins;
	if (!platform.isNativePlatform()) {
		return yield* new NativeFailed({
			message: "This page was built for the installed app and runs outside it, where the browser would keep the login unencrypted",
		});
	}
	const onResume = yield* resumeEvents;
	yield* themedBars(app);
	yield* backGesture;
	yield* openLinks(app);
	yield* shareSheet;
	return { onResume };
});
