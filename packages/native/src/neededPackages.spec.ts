import { expect } from "vitest";
import { PART_PLUGINS } from "#test/notesApp.ts";
import { listsPluginOf, webBundle, withParts } from "#test/webBundle.ts";

webBundle.it(
	"Quality accepts every package that sync asks an app with every part for",
	[withParts("haptics", "push", "storeUpdates", "tabBar")],
	function* ({ unusedPackages }) {
		expect(yield* unusedPackages()).toStrictEqual([]);
	},
);

for (const part of ["haptics", "push", "storeUpdates", "tabBar"] as const) {
	webBundle.it(
		`Quality reports the plugin of the ${part} part in an app that does not start it`,
		[listsPluginOf(part)],
		function* ({ unusedPackages }) {
			expect(yield* unusedPackages()).toStrictEqual([`dependencies:${PART_PLUGINS[part]}`]);
		},
	);
}
