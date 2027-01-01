import { expect } from "vitest";
import { scanStory } from "#test/scanStory.ts";

const YOGURT = "5201054017395";
const MILK = "96385074";

scanStory.it("a barcode is read, the camera closes, and the next scan reads another", [], function* (page) {
	yield* page.presses("Scan");
	yield* page.timePasses("1 second");
	expect([page.statuses(), page.cameras()]).toStrictEqual([["Point the camera at the barcode on the package."], { open: 1, opened: 1 }]);
	page.sees(YOGURT);
	yield* page.timePasses("1 second");
	expect([page.text("output"), page.cameras().open]).toStrictEqual([`Nobody has added ${YOGURT} yet.`, 0]);
	page.sees(MILK);
	yield* page.presses("Scan again");
	yield* page.timePasses("1 second");
	expect([page.text("output"), page.cameras()]).toStrictEqual([`Nobody has added ${MILK} yet.`, { open: 0, opened: 2 }]);
});

scanStory.it("one product after the other is read with one camera, and one that stays in front of it counts once", [], function* (page) {
	yield* page.presses("Count");
	for (const code of [YOGURT, MILK, YOGURT]) {
		page.sees(code);
		yield* page.timePasses("3 seconds");
	}
	expect([page.text("output"), page.cameras()]).toStrictEqual([`${YOGURT}, ${MILK}, ${YOGURT}`, { open: 1, opened: 1 }]);
});

scanStory.it("a code with a wrong digit and the address beside it do not count", [], function* (page) {
	page.sees("5201054017396", "https://example.com");
	yield* page.presses("Scan");
	yield* page.timePasses("2 seconds");
	expect(page.exists("output")).toBe(false);
	page.sees("https://example.com", YOGURT);
	yield* page.timePasses("1 second");
	expect(page.text("output")).toContain(YOGURT);
});

scanStory.it("whoever closes it is not filmed any more", [], function* (page) {
	yield* page.presses("Scan");
	yield* page.timePasses("1 second");
	yield* page.closes();
	expect([page.open(), page.cameras()]).toStrictEqual([[], { open: 0, opened: 1 }]);
});

scanStory.it("a call that takes the camera is told, and it tries again", [], function* (page) {
	yield* page.presses("Scan");
	yield* page.timePasses("1 second");
	page.callTakesCamera();
	yield* page.timePasses("1 second");
	expect([page.alerts(), page.cameras().open]).toStrictEqual([["The camera stopped, such as for a call."], 0]);
	page.sees(YOGURT);
	yield* page.presses("Try again");
	yield* page.timePasses("1 second");
	expect(page.text("output")).toContain(YOGURT);
});

scanStory.it("without permission it says what to do, and tries again", [], function* (page) {
	page.allowsCamera(false);
	page.sees(YOGURT);
	yield* page.presses("Scan");
	expect(page.alerts()).toStrictEqual(["The camera is not allowed here. Allow it in the settings of your browser or phone."]);
	page.allowsCamera(true);
	yield* page.presses("Try again");
	yield* page.timePasses("1 second");
	expect(page.text("output")).toContain(YOGURT);
});
