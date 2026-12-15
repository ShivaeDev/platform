import { Effect } from "effect";
import { registerListener } from "#client/adapters/phoneCalls.ts";
import { type NativePage, PhonePlugins } from "#client/PhonePlugins.ts";

// On Android the bar's plugin keeps a tap on the selected tab to itself, so the generated project watches the bar that exists for one. A
// project generated before it could does not know the call.
const onAndroid = Effect.fnUntraced(function* <R>(call: (page: NativePage) => Effect.Effect<void, unknown, R>) {
	const { page, platform } = yield* PhonePlugins;
	if (platform.getPlatform() !== "android") {
		return;
	}
	yield* call(page).pipe(
		Effect.timeout("5 seconds"),
		Effect.catch((cause) => Effect.logDebug("A tap on the selected tab does not reach the app", cause)),
	);
});

export const watchTabs = onAndroid((page) => Effect.tryPromise(() => page.watchTabs()));

export function onSelectedTabTap(listener: (index: number) => void) {
	return onAndroid((page) => registerListener(() => page.addListener("selectedTabTap", ({ index }) => listener(index))));
}
