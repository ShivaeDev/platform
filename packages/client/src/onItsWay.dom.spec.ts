import { expect } from "vitest";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { microphone } from "#test/uses/DictationPage.ts";
import { db } from "#test/uses/db.ts";
import { opens, uses } from "#test/uses/story.ts";

uses.it("a command of several steps is on its way until the last one is over", [opens("/fault/rows")], function* ({ ada, theServer }) {
	const second = `notes.write {"id":"b","words":"both"}`;
	yield* theServer.holds(second);
	yield* ada.pressesOnly("Write both");
	yield* ada.looksAgain();
	yield* outcomes([
		["stored", db.notes[0]?.words, "both"],
		["on the screen", () => ada.finds("Writing both"), ["Writing both"]],
	]);
	yield* theServer.letsGo(second);
	expect(yield* ada.sees()).not.toContain("Writing both");
});

uses.it("two commands in a row are on their way until the second is done", [opens("/sound")], function* ({ ada, theServer }) {
	yield* theServer.holds("testers.syncRoles");
	yield* ada.pressesOnly("Reset");
	yield* ada.looksAgain();
	yield* outcomes([
		["sent", () => theServer.got("testers.syncRoles"), [{}]],
		["on the screen", () => ada.finds("Resetting…"), ["Resetting…"]],
	]);
	yield* theServer.letsGo("testers.syncRoles");
	expect(yield* ada.sees()).not.toContain("Resetting…");
});

uses.it("a form that is on its way counts as sending, with its input", [opens("/names")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.add");
	yield* ada.typesOnly("Name (optional)", "Eggs");
	yield* ada.pressesOnly("Save");
	yield* ada.looks();
	yield* outcomes([
		["sent", () => theServer.got("shopping.add"), [expect.objectContaining({ name: "Eggs" })]],
		["on the screen", () => ada.finds("Adding Eggs"), ["Adding Eggs"]],
	]);
	yield* theServer.letsGo("shopping.add");
	expect(yield* ada.sees()).not.toContain("Adding Eggs");
});

uses.it("two that are added at once both say so", [opens("/catalog")], function* ({ ada, theServer }) {
	yield* ada.types("Search movies and series", "ali");
	yield* ada.waits("300 millis");
	yield* theServer.holds("items.addFromCatalog");
	yield* ada.pressesOnly("Add: Alien");
	yield* ada.pressesOnly("Add: Aliens");
	yield* theServer.letsGo("items.addFromCatalog");
	expect((yield* ada.sees()).match(/Added\./gu)).toStrictEqual(["Added.", "Added."]);
});

uses.it("the match is about the film she said yes to, though she went on", [opens("/swipe")], function* ({ ada, theServer }) {
	yield* ada.presses("no");
	const heat = yield* theServer.delaysNext("items.respond");
	yield* ada.pressesOnly("yes");
	yield* ada.pressesOnly("no");
	yield* ada.looksAgain();
	yield* heat;
	yield* ada.settles();
	expect(yield* ada.sees()).toContain("You both said yes to “Heat”.");
});

uses.it("the stars open also when the line goes before the answer is there", [opens("/front")], function* ({ ada, theServer }) {
	yield* theServer.answersLate("items.setProgress");
	yield* ada.pressesOnly("Yes");
	yield* ada.looksAgain();
	expect(yield* ada.sees()).not.toContain("did you watch it?");
	yield* theServer.letsGo("answer items.setProgress");
	expect(yield* ada.sees()).toContain("Stars for Heat");
});

uses.it("the stars open also when Retry got the answer through", [opens("/front")], function* ({ ada, theServer }) {
	yield* theServer.breaks("items.setProgress", new ServiceUnavailable({ message: "" }));
	yield* ada.presses("Yes");
	yield* theServer.works("items.setProgress");
	yield* ada.presses("Retry");
	expect(yield* ada.sees()).toContain("Stars for Heat");
});

uses.it("the line goes before the answer is there, and the stars open all the same", [opens("/front")], function* ({ ada, theServer }) {
	yield* theServer.holds("items.setProgress");
	yield* ada.pressesOnly("Yes");
	yield* theServer.tells(() => {
		db.plan = null;
	});
	expect(yield* ada.sees()).not.toContain("did you watch it?");
	yield* theServer.letsGo("items.setProgress");
	expect(yield* ada.sees()).toContain("Stars for Heat");
});

uses.it("one press picks a photo, uploads it and keeps it", [opens("/evening")], function* ({ ada, theServer }) {
	yield* theServer.holds("photos.upload");
	yield* ada.picksWaitBefore("Add a photo", new File(["x"], "us.jpg", { type: "image/jpeg" }));
	expect(yield* ada.sees()).toContain("Adding…");
	yield* theServer.letsGo("photos.upload");
	expect(yield* ada.sees()).toContain("Photo us.jpg");
});

uses.it("a simulation says how far it is, and Stop keeps what it has", [opens("/simulation")], function* ({ ada }) {
	yield* ada.pressesOnly("Run");
	yield* ada.timePasses("2500 millis");
	expect(yield* ada.sees()).toContain("2 of 4");
	yield* ada.pressesOnly("Stop");
	yield* ada.timePasses("1 second");
	yield* ada.settles();
	expect(yield* ada.sees()).toContain("3 lives simulated.");
});

uses.it("the microphone closes when she leaves the page", [opens("/dictation")], function* ({ ada }) {
	const { closed, opened } = microphone;
	yield* ada.presses("Talk");
	yield* outcomes([
		["on the screen", () => ada.finds("Listening…"), ["Listening…"]],
		["stored", microphone.opened, opened + 1],
	]);
	yield* ada.presses("Leave");
	yield* ada.looksAgain();
	expect(microphone.closed).toBe(closed + 1);
});
