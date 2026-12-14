import { Effect } from "effect";
import { registerListener } from "#client/adapters/phoneCalls.ts";
import { barOptions, type DrawnBar } from "#client/parts/barOptions.ts";
import { TabBarPlugin } from "#client/parts/TabBarPlugin.ts";

function answered<A, E, R>(call: Effect.Effect<A, E, R>) {
	return Effect.timeout(call, "5 seconds");
}

export const phoneTabs = Effect.gen(function* () {
	const plugin = yield* TabBarPlugin;
	// Without the animation iOS 26 takes its bar apart and moves the page while a dialog opens over it.
	function hide(animated: boolean) {
		return Effect.tryPromise(() => plugin.setTabbar({ animated, hidden: true }));
	}
	return {
		draw: (bar: DrawnBar) => answered(Effect.tryPromise(() => plugin.setTabbar(barOptions(bar)))),
		hide: (animated: boolean) => answered(hide(animated)),
		leave: hide(true).pipe(Effect.ignore, Effect.forkDetach({ startImmediately: true })),
		// How much of the page's bottom is covered, with the phone's own safe area in it.
		onHeight: (listener: (height: number) => void) =>
			answered(registerListener(() => plugin.addListener("safeAreaChanged", ({ insets }) => listener(insets.bottom)))),
		onTap: (listener: (id: string) => void) => answered(registerListener(() => plugin.addListener("tabSelect", ({ id }) => listener(id)))),
	};
});
