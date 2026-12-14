import { Effect } from "effect";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { attributes, textOf } from "#test/projectText.ts";

// Outside a phone Capacitor refuses the call and names the plugin it was for.
export const pageCallsPlugin = Effect.gen(function* () {
	const { page } = yield* PhonePlugins;
	const refusal = yield* Effect.flip(Effect.tryPromise({ catch: String, try: () => page.show({ background: "#0d1117", dark: true }) }));
	return attributes(refusal, /"(?<value>\w+)" plugin is not implemented/gu).join("");
});

function methodOf(activity: string, name: string): string {
	return attributes(activity, new RegExp(`    public void ${name}\\([^)]*\\) \\{\\n(?<value>[\\s\\S]*?)\\n    \\}`, "gu")).join("");
}

function launchScreenWaits(activity: string, created: string): string {
	const [name = ""] = attributes(created, /long latest = SystemClock\.uptimeMillis\(\) \+ (?<value>\w+);/gu);
	const [limit = "any number of"] = attributes(activity, new RegExp(`long ${name} = (?<value>\\d+);`, "gu"));
	const untilColor = /setKeepOnScreenCondition\(\(\) -> background == null && SystemClock\.uptimeMillis\(\) < latest\)/u.test(created);
	return untilColor ? `for the page's color, ${limit} ms at most` : "for something else";
}

// How Android learns the page's color, and what keeps it.
export const androidPageColor = Effect.fn("NativeStory.androidPageColor")(function* (root: string, id: string) {
	const activity = (yield* textOf(root, `android/app/src/main/java/${id.replaceAll(".", "/")}/MainActivity.java`)) ?? "";
	const created = methodOf(activity, "onCreate");
	const [registered = ""] = attributes(created, /registerPlugin\((?<value>\w+)\.class\);[\s\S]*super\.onCreate/gu);
	const plugin = new RegExp(`@CapacitorPlugin\\(name = "(?<value>\\w+)"\\)\\s*public static class ${registered} extends Plugin`, "gu");
	return {
		hears: attributes(activity, plugin).join(""),
		launchScreenWaits: launchScreenWaits(activity, created),
		paintsAgainAfterChange: /super\.onConfigurationChanged\(configuration\);\s*paint\(\);/u.test(methodOf(activity, "onConfigurationChanged")),
		paintsWhenTold: /activity\.background = background;[\s\S]*activity\.paint\(\);/u.test(activity),
	};
});
