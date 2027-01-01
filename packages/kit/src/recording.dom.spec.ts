import { expect } from "vitest";
import { usesStory } from "#test/usesStory.ts";

const HEARD = ["assistant.transcribe", { audio: new TextEncoder().encode("two eggs"), mediaType: "audio/webm" }];

usesStory.it("what somebody says is sent, and the microphone closes", [], function* (page) {
	yield* page.presses("Speak");
	yield* page.speaks("65 seconds");
	expect([page.text("[role=timer]"), page.microphones().open]).toStrictEqual(["1:05", 1]);
	yield* page.presses("Send");
	expect([page.told(), page.open(), page.microphones(), page.calls()]).toStrictEqual(["sent Two eggs", [], { open: 0, opened: 1 }, [HEARD]]);
});

usesStory.it("when the server is away, what was said is still there for another try", [], function* (page) {
	yield* page.presses("Speak");
	yield* page.speaks("3 seconds");
	page.serverFails();
	yield* page.presses("Add to draft");
	expect(page.open()).toContain("Say it");
	yield* page.speaks("3 seconds");
	expect([page.text("[role=timer]"), page.microphones()]).toStrictEqual(["0:03", { open: 0, opened: 1 }]);
	yield* page.presses("Add to draft");
	expect(page.calls()).toStrictEqual([HEARD, HEARD]);
});

usesStory.it("a finger that slips beside it throws nothing away", [], function* (page) {
	yield* page.presses("Speak");
	yield* page.speaks("3 seconds");
	yield* page.pressesOutside();
	expect([page.open(), page.microphones().open]).toStrictEqual([["Say it"], 1]);
});

usesStory.it("whoever closes it is not listened to any more, and starts anew the next time", [], function* (page) {
	yield* page.presses("Speak");
	yield* page.speaks("3 seconds");
	yield* page.presses("Delete");
	expect([page.open(), page.microphones().open, page.calls()]).toStrictEqual([[], 0, []]);
	yield* page.presses("Speak");
	expect([page.text("[role=timer]"), page.microphones()]).toStrictEqual(["0:00", { open: 1, opened: 2 }]);
});

usesStory.it("without permission it says what to do, and tries again", [], function* (page) {
	page.allows(false);
	yield* page.presses("Speak");
	expect(page.alerts()).toStrictEqual(["The microphone is not allowed here. Allow it in the settings of your browser or phone."]);
	expect(page.controls("Send")).toStrictEqual([]);
	page.allows(true);
	yield* page.presses("Try again");
	expect([page.alerts(), page.microphones().open]).toStrictEqual([[], 1]);
});

usesStory.it("a forgotten microphone closes after two minutes and keeps what it heard", [], function* (page) {
	yield* page.presses("Speak");
	yield* page.speaks("3 minutes");
	expect([page.text("[role=timer]"), page.statuses(), page.microphones().open]).toStrictEqual(["2:00", ["That was all it can take."], 0]);
	yield* page.presses("Send");
	expect(page.calls()).toStrictEqual([HEARD]);
});
