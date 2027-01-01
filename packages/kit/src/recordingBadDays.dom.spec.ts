import { expect } from "vitest";
import { Button } from "#Button.ts";
import { Recording } from "#Recording.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { keepsHeard } from "#test/keepsHeard.ts";
import { says } from "#test/saidPage.ts";
import { servedStory } from "#test/servedStory.ts";
import { usesStory } from "#test/usesStory.ts";

const { draws, it } = drawnStory;
const recording = { microphones: { open: 1, opened: 1 }, open: ["Say it"] };

usesStory.it("a headset that is unplugged ends the recording, and what it heard is sent", [], function* (page) {
	yield* page.presses("Speak");
	yield* page.speaks("20 seconds");
	page.isUnplugged();
	yield* page.speaks("5 seconds");
	expect([page.text("[role=timer]"), page.statuses()]).toStrictEqual(["0:20", ["The microphone was cut off. What it heard until then is here."]]);
	yield* page.presses("Send");
	expect(page.told()).toBe("sent Two eggs");
});

usesStory.it("a swipe, a tap beside it or the back of the phone does not throw away what was said, and its cross does", [], function* (page) {
	yield* page.presses("Speak");
	yield* page.speaks("20 seconds");
	yield* page.closes();
	expect({ microphones: page.microphones(), open: page.open() }).toStrictEqual(recording);
	yield* page.presses("Close");
	expect([page.open(), page.microphones().open]).toStrictEqual([[], 0]);
});

usesStory.it("whoever closes it while the browser still asks is not listened to after the yes", [], function* (page) {
	const browser = page.asks();
	yield* page.presses("Speak");
	yield* page.closes();
	expect(page.open()).toStrictEqual([]);
	browser.allows();
	yield* page.speaks("1 second");
	expect(page.microphones()).toStrictEqual({ open: 0, opened: 1 });
});

usesStory.it("a browser that cannot record lets go of the microphone", [], function* (page) {
	page.cannotRecord();
	yield* page.presses("Speak");
	expect([page.alerts(), page.microphones()]).toStrictEqual([["There is no microphone to hear you."], { open: 0, opened: 1 }]);
});

usesStory.it("the phone does not lock itself while somebody speaks, and may once nobody does", [], function* (page) {
	yield* page.presses("Speak");
	yield* page.speaks("60 seconds");
	expect(page.screenStaysOn()).toBe(true);
	yield* page.speaks("60 seconds");
	expect([page.screenStaysOn(), page.open()]).toStrictEqual([false, ["Say it"]]);
});

usesStory.it("who presses Send twice sends once", [], function* (page) {
	page.serverHolds();
	yield* page.presses("Speak");
	yield* page.speaks("3 seconds");
	yield* page.presses("Send", 0, 2);
	yield* page.serverAnswers();
	expect([page.calls().length, page.told()]).toStrictEqual([1, "sent Two eggs"]);
});

it(
	"two on one page each send what they heard themselves",
	[draws((h) => [...["Morning", "Evening"].map((name) => h.section.key(name).children(Recording(h, (recorded) => keepsHeard(h, name, recorded))))])],
	function* (page) {
		expect(page.microphones()).toStrictEqual({ open: 2, opened: 2 });
		yield* page.presses("Morning");
		expect(page.microphones()).toStrictEqual({ open: 1, opened: 2 });
		yield* page.presses("Evening");
		expect([page.microphones().open, page.told()]).toStrictEqual([0, "Morning: two eggs,Evening: one apple"]);
	},
);

it(
	"what comes and goes around it leaves it listening",
	[
		draws((h, has) => [
			has("a message") && h.p("Somebody wrote to you"),
			!has("a message") && Recording(h, () => Button(h, "First").on("click", says("first"))),
			Recording(h, () => Button(h, "Second").on("click", says("second"))),
		]),
	],
	function* (page) {
		yield* page.timePasses("5 seconds");
		yield* page.happens("a message");
		expect([page.text("[role=timer]"), page.microphones()]).toStrictEqual(["0:05", { open: 1, opened: 2 }]);
	},
);

servedStory.it("the server draws a page that records, and the browser asks for the microphone", [], function* (page) {
	yield* page.browserTakesOver();
	expect([page.failures(), page.sentWords(), page.microphones().open]).toStrictEqual([[], expect.stringContaining("Allow the microphone…"), 1]);
	yield* page.presses("Start");
	expect([page.open(), page.controls("Keep").map(({ textContent }) => textContent)]).toStrictEqual([[], ["Keep"]]);
});
