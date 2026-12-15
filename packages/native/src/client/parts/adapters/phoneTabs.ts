import { Effect } from "effect";
import { registerListener } from "#client/adapters/phoneCalls.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { barTheme } from "#client/parts/adapters/barTheme.ts";
import { watchTabs } from "#client/parts/adapters/selectedTab.ts";
import { barOptions, type DrawnBar } from "#client/parts/barOptions.ts";
import { TabBarPlugin } from "#client/parts/TabBarPlugin.ts";

function answered<A, E, R>(call: Effect.Effect<A, E, R>) {
	return Effect.timeout(call, "5 seconds");
}

export const phoneTabs = Effect.gen(function* () {
	const plugin = yield* TabBarPlugin;
	const { platform } = yield* PhonePlugins;
	// The animation lies over what comes next, so Android goes without it. Without it iOS 26 takes its bar apart and moves the page.
	const hide = Effect.tryPromise(() => plugin.setTabbar({ animated: platform.getPlatform() === "ios", hidden: true }));
	return {
		draw: (bar: DrawnBar) =>
			answered(Effect.tryPromise(() => plugin.setTabbar(barOptions(bar)))).pipe(Effect.andThen(barTheme(bar.dark)), Effect.andThen(watchTabs)),
		hide: answered(hide),
		leave: hide.pipe(Effect.ignore, Effect.forkDetach({ startImmediately: true })),
		// How much of the page's bottom is covered, with the phone's own safe area in it.
		onHeight: (listener: (height: number) => void) =>
			answered(registerListener(() => plugin.addListener("safeAreaChanged", ({ insets }) => listener(insets.bottom)))),
		onTap: (listener: (id: string) => void) => answered(registerListener(() => plugin.addListener("tabSelect", ({ id }) => listener(id)))),
	};
});
