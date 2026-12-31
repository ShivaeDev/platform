import { Effect } from "effect";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { activityOf, methodOf } from "#test/mainActivity.ts";
import { attributes } from "#test/projectText.ts";

// Outside a phone Capacitor refuses the call and names the plugin it was for.
export const pageCallsPlugin = Effect.gen(function* () {
	const { page } = yield* PhonePlugins;
	const refusal = yield* Effect.flip(Effect.tryPromise({ catch: String, try: () => page.show({ background: "#0d1117", dark: true }) }));
	return attributes(refusal, /"(?<value>\w+)" plugin is not implemented/gu).join("");
});

function launchScreenWaits(activity: string, created: string): string {
	const [name = ""] = attributes(created, /long latest = SystemClock\.uptimeMillis\(\) \+ (?<value>\w+);/gu);
	const [limit = "any number of"] = attributes(activity, new RegExp(`long ${name} = (?<value>\\d+);`, "gu"));
	const untilColor = /setKeepOnScreenCondition\(\(\) -> background == null && SystemClock\.uptimeMillis\(\) < latest\)/u.test(created);
	return untilColor ? `for the page's color, ${limit} ms at most` : "for something else";
}

// How Android learns the page's color, and what keeps it.
export const androidPageColor = Effect.fn("NativeStory.androidPageColor")(function* (root: string, id: string) {
	const { activity, created, plugin } = yield* activityOf(root, id);
	return {
		hears: plugin,
		launchScreenWaits: launchScreenWaits(activity, created),
		opensSignIn: methodOf(activity, "openSignIn") !== "",
		paintsAgainAfterChange: /super\.onConfigurationChanged\(configuration\);\s*paint\(\);/u.test(methodOf(activity, "onConfigurationChanged")),
		paintsWhenTold: /activity\.background = background;[\s\S]*activity\.paint\(\);/u.test(activity),
	};
});
