import { Effect } from "effect";
import { attributes, textOf } from "#test/projectText.ts";

export function methodOf(activity: string, name: string): string {
	return attributes(activity, new RegExp(`    public void ${name}\\([^)]*\\) \\{\\n(?<value>[\\s\\S]*?)\\n    \\}`, "gu")).join("");
}

export const activityOf = Effect.fn("NativeStory.activityOf")(function* (root: string, id: string) {
	const activity = (yield* textOf(root, `android/app/src/main/java/${id.replaceAll(".", "/")}/MainActivity.java`)) ?? "";
	const created = methodOf(activity, "onCreate");
	const [registered = ""] = attributes(created, /registerPlugin\((?<value>\w+)\.class\);[\s\S]*super\.onCreate/gu);
	const plugin = new RegExp(`@CapacitorPlugin\\(name = "(?<value>\\w+)"\\)\\s*public static class ${registered} extends Plugin`, "gu");
	return { activity, created, plugin: attributes(activity, plugin).join("") };
});
