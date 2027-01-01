import { expect } from "vitest";
import { Checkbox } from "#Checkbox.ts";
import { Switch } from "#Switch.ts";
import { saves } from "#test/answers.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { says } from "#test/saidPage.ts";
import { Roster } from "#test/uses/Roster.ts";

const { draws, it } = drawnStory;

it(
	"a person changes their mind while a switch saves: it shows the last choice and sends it after the first answer",
	[draws((h) => Switch(h, "Mail", { onDone: says("saved"), runs: saves }).checked(false))],
	function* (page) {
		page.serverHolds();
		yield* page.presses("Mail");
		expect(page.checked("Mail")).toStrictEqual([true]);
		yield* page.presses("Mail");
		expect([page.checked("Mail"), page.calls()]).toStrictEqual([[false], [["assistant.allow", {}]]]);
		yield* page.serverAnswers();
		expect([page.checked("Mail"), page.calls(), page.told()]).toStrictEqual([
			[false],
			[
				["assistant.allow", {}],
				["assistant.disallow", {}],
			],
			"saved",
		]);
	},
);

it(
	"a switch shows what was chosen until the page says it, and goes back when saving fails",
	[draws((h, has) => Switch(h, "Mail", { runs: saves }).checked(has("on")))],
	function* (page) {
		yield* page.presses("Mail");
		yield* page.happens("something else");
		expect([page.checked("Mail"), page.focused()]).toStrictEqual([[true], "Mail"]);
		yield* page.happens("on");
		page.serverFails();
		yield* page.presses("Mail");
		expect(page.checked("Mail")).toStrictEqual([true]);
	},
);

it(
	"a switch whose new value never comes says again what the page says",
	[draws((h) => Switch(h, "Mail", { runs: saves }).checked(false))],
	function* (page) {
		yield* page.presses("Mail");
		expect(page.checked("Mail")).toStrictEqual([true]);
		yield* page.timePasses("3 seconds");
		expect(page.checked("Mail")).toStrictEqual([false]);
	},
);

it(
	"two switches of one name keep apart, and a box that asks stays as it was after a no",
	[
		draws((h, has) => [
			Switch(h, "Mail", { runs: saves }).checked(has("on")),
			Switch(h, "Mail", { runs: saves }).checked(false),
			Checkbox(h, "Share", { asks: { description: "Everybody sees it", title: "Share it?" } })
				.checked(false)
				.on("change", says("shared")),
		]),
	],
	function* (page) {
		page.serverHolds();
		yield* page.presses("Mail", 1);
		expect(page.checked("Mail")).toStrictEqual([false, true]);
		yield* page.happens("on");
		expect(page.checked("Mail")).toStrictEqual([true, true]);
		yield* page.presses("Share");
		expect([page.open(), page.checked("Share")]).toStrictEqual([["Share it?"], [false]]);
		yield* page.presses("Cancel");
		expect([page.open(), page.checked("Share")]).toStrictEqual([[], [false]]);
	},
);

it(
	"a box that is off stays as it is, and says why below it",
	[
		draws((h) => [
			Checkbox(h, "Share it", { disabled: "Only the owner can", hint: "Ben sees it" }).on("change", says("shared")),
			Switch(h, "Loud", { disabled: "Not at night" }).checked(false).on("change", says("loud")),
		]),
	],
	function* (page) {
		yield* page.presses("Share it");
		yield* page.presses("Loud");
		expect([page.checked("Share it"), page.checked("Loud"), page.told()]).toStrictEqual([[false], [false], ""]);
		expect([page.described("Share it"), page.described("Loud")]).toStrictEqual([["Ben sees it Only the owner can"], ["Not at night"]]);
	},
);

it(
	"two lists of one kind stand on a page, and each keeps its own choice",
	[draws((h) => ["Ada", "Ben"].map((name) => Roster(h, { key: name, props: { people: [name] } })))],
	function* (page) {
		yield* page.presses("7 days", 1);
		expect([page.checked("List"), page.checked("7 days")]).toStrictEqual([
			[true, false],
			[false, true],
		]);
	},
);
