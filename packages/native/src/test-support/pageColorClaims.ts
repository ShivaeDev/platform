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

// How Android learns the page's color, and what keeps it.
export const androidPageColor = Effect.fn("NativeStory.androidPageColor")(function* (root: string, id: string) {
	const activity = (yield* textOf(root, `android/app/src/main/java/${id.replaceAll(".", "/")}/MainActivity.java`)) ?? "";
	const created = methodOf(activity, "onCreate");
	const [registered = ""] = attributes(created, /registerPlugin\((?<value>\w+)\.class\);[\s\S]*super\.onCreate/gu);
	const plugin = new RegExp(`@CapacitorPlugin\\(name = "(?<value>\\w+)"\\)\\s*public static class ${registered} extends Plugin`, "gu");
	return {
		hears: attributes(activity, plugin).join(""),
		launchScreenWaits: /setKeepOnScreenCondition\(\(\) -> background == null && SystemClock\.uptimeMillis\(\) < latest\)/u.test(created),
		paintsAgainAfterChange: /super\.onConfigurationChanged\(configuration\);\s*paint\(\);/u.test(methodOf(activity, "onConfigurationChanged")),
		paintsWhenTold: /activity\.background = background;[\s\S]*activity\.paint\(\);/u.test(activity),
	};
});
