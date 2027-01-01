import { Effect } from "effect";
import { expect } from "vitest";
import { CopyButton } from "#CopyButton.ts";
import { drawnStory } from "#test/drawnStory.ts";

const { draws, it } = drawnStory;
const BY_HAND = "Could not copy. The text is selected, so copy it yourself.";

const INVITE = "https://both.test/join/k7f2";
const invites = draws((h) => CopyButton(h, "Copy invite", { text: INVITE }));

it("a text is copied, and the button says so for a moment", [invites], function* (page) {
	yield* page.presses("Copy invite");
	expect([page.copied(), page.controls("Copied").length, page.statuses()]).toStrictEqual([INVITE, 1, ["Copied"]]);
	yield* page.timePasses("3 seconds");
	expect([page.controls("Copied").length, page.controls("Copy invite").length]).toStrictEqual([0, 1]);
});

it("where the browser refuses, the text stands there selected, to be copied by hand", [invites], function* (page) {
	page.clipboardRefuses();
	yield* page.presses("Copy invite");
	expect([page.alerts(), page.focused(), page.value({ label: "Copy invite" })]).toStrictEqual([[BY_HAND], "Copy invite", INVITE]);
});

it(
	"a text that changed since the browser refused it does not stand there to copy by hand",
	[draws((h, has) => CopyButton(h, "Copy stack", { text: has("another error") ? "new" : "old" }))],
	function* (page) {
		page.clipboardRefuses();
		yield* page.presses("Copy stack");
		yield* page.happens("another error");
		expect(page.alerts()).toStrictEqual([]);
		yield* page.presses("Copy stack");
		expect(page.value({ label: "Copy stack" })).toBe("new");
	},
);

const made = { text: Effect.delay(Effect.succeed("MNDRPLAN1:abc"), "1 second") };

it("a text that takes a moment to make is copied once it is there", [draws((h) => CopyButton(h, "Copy all plans", made))], function* (page) {
	yield* page.presses("Copy all plans");
	expect([page.copied(), page.controls("Copied").length]).toStrictEqual(["", 0]);
	yield* page.timePasses("1 second");
	expect([page.copied(), page.controls("Copied").length]).toStrictEqual(["MNDRPLAN1:abc", 1]);
});

it("a made text is not lost when the browser refuses it", [draws((h) => CopyButton(h, "Copy all plans", made))], function* (page) {
	page.clipboardRefuses();
	yield* page.presses("Copy all plans");
	yield* page.timePasses("1 second");
	expect([page.alerts(), page.value({ label: "Copy all plans" })]).toStrictEqual([[BY_HAND], "MNDRPLAN1:abc"]);
});

it(
	"a text that could not be made says why",
	[draws((h) => CopyButton(h, "Copy all plans", { text: Effect.fail({ message: "This plan is too large." }) }))],
	function* (page) {
		yield* page.presses("Copy all plans");
		expect([page.alerts(), page.copied()]).toStrictEqual([["This plan is too large."], ""]);
	},
);
