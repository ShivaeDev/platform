import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { PART_PLUGINS } from "#test/notesApp.ts";
import { webBundle, withParts } from "#test/webBundle.ts";

const EVERY_APP = ["androidBridge", "Capacitor", "SecureStorage", "SystemBars"];

webBundle.it(
	"the web build of an app with every part holds no Capacitor code, no part and no phone entry, and the safe-area rules that its screens share with the phone",
	[withParts("haptics", "push", "storeUpdates", "tabBar", "updates")],
	function* ({ builds, filesWith, phoneCode }) {
		expect(yield* builds("production")).toBe("built");

		yield* outcomes([
			["the page itself", () => filesWith("production", "Notes on the web"), 1],
			["phone code", () => phoneCode("production"), []],
			["phone entry", () => filesWith("production", "Notes on a phone"), 0],
			["safe-area rules", () => filesWith("production", "--safe-top"), 1],
		]);
	},
);

webBundle.it(
	"the phone's build of an app without parts holds the phone entry, what every app needs and the safe-area rules, and no part that its screens could use",
	[],
	function* ({ builds, filesWith, phoneCode }) {
		expect(yield* builds("native")).toBe("built");

		yield* outcomes([
			["phone code", () => phoneCode("native"), EVERY_APP],
			["phone entry", () => filesWith("native", "Notes on a phone"), 1],
			["safe-area rules", () => filesWith("native", "--safe-top"), 1],
		]);
	},
);

webBundle.it("a part adds its own code to the phone's build and that of no other part", [withParts("haptics")], function* ({ builds, phoneCode }) {
	yield* outcomes([
		["build", () => builds("native"), "built"],
		["phone code", () => phoneCode("native"), ["androidBridge", "Capacitor", "Haptics", "SecureStorage", "SystemBars"]],
	]);
});

webBundle.it(
	"Quality accepts every package that sync asks for, and reports the plugins once the app starts none of their parts",
	[withParts("haptics", "push", "storeUpdates", "tabBar", "updates")],
	function* ({ startsNoPart, unusedPackages }) {
		expect(yield* unusedPackages()).toStrictEqual([]);

		yield* startsNoPart();

		expect(yield* unusedPackages()).toStrictEqual(Object.values(PART_PLUGINS).map((plugin) => `dependencies:${plugin}`));
	},
);
