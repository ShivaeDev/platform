import { Effect } from "effect";
import { attributes, textOf } from "#test/projectText.ts";

// What every viewport of the page says, as the browser reads it: the last value of a name counts.
export const viewportsOf = Effect.fn("NativeStory.viewportsOf")(function* (root: string, file: string) {
	const page = (yield* textOf(root, file)) ?? "";
	return attributes(page, /<meta\s[^>]*name=["']?viewport[^>]*content=["'](?<value>[^"']*)/gu).map((content) =>
		Object.fromEntries(content.split(/[\s,;]+/u).map((setting) => setting.split("=", 2))),
	);
});
