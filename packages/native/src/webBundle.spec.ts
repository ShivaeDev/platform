import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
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

const PARTS = [
	["haptics", ["androidBridge", "Capacitor", "Haptics", "SecureStorage", "SystemBars"]],
	["push", ["androidBridge", "Capacitor", "NativePush", "PushNotifications", "SecureStorage", "SystemBars"]],
	["storeUpdates", ["androidBridge", "AppUpdateWeb", "Capacitor", "itunes.apple.com", "SecureStorage", "SystemBars"]],
	["tabBar", ["androidBridge", "Capacitor", "NativeNavigation", "SecureStorage", "SystemBars"]],
	["updates", ["androidBridge", "Capacitor", "CapacitorUpdater", "native-update+jwt", "SecureStorage", "SystemBars"]],
] as const;

for (const [part, code] of PARTS) {
	webBundle.it(`the phone's build of an app with the ${part} part adds that part and no other`, [withParts(part)], function* ({ builds, phoneCode }) {
		yield* outcomes([
			["build", () => builds("native"), "built"],
			["phone code", () => phoneCode("native"), code],
		]);
	});
}
