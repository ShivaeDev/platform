import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { webBundle } from "#test/webBundle.ts";

webBundle.it("the web build holds no Capacitor code, no phone entry and no safe-area rules", [], function* ({ builds, filesWith, phoneCode }) {
	expect(yield* builds("production")).toBe("built");

	yield* outcomes([
		["the page itself", () => filesWith("production", "Notes on the web"), 1],
		["phone code", () => phoneCode("production"), []],
		["phone entry", () => filesWith("production", "Notes on a phone"), 0],
		["safe-area rules", () => filesWith("production", "--safe-top"), 0],
	]);
});

webBundle.it(
	"the phone's build holds the phone entry, Capacitor with its plugins and the safe-area rules",
	[],
	function* ({ builds, filesWith, phoneCode }) {
		expect(yield* builds("native")).toBe("built");

		yield* outcomes([
			["phone code", () => phoneCode("native"), ["androidBridge", "Capacitor", "SecureStorage", "SystemBars"]],
			["phone entry", () => filesWith("native", "Notes on a phone"), 1],
			["safe-area rules", () => filesWith("native", "--safe-top"), 1],
		]);
	},
);
