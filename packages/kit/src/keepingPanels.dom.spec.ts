import { expect } from "vitest";
import { send } from "@shivaedev/client/ui/send.ts";
import { CircleQuestionMarkIcon } from "@shivaedev/icon/CircleQuestionMarkIcon.ts";
import { Button } from "#Button.ts";
import { Details } from "#Details.ts";
import { Dialog } from "#Dialog.ts";
import { IconButton } from "#IconButton.ts";
import { ListRow } from "#ListRow.ts";
import { Popover } from "#Popover.ts";
import { Row } from "#Row.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { editNote, Rename, renameInMenu } from "#test/noteRows.ts";
import { says } from "#test/saidPage.ts";
import { api } from "#test/uses/api.ts";

const { draws, it } = drawnStory;

it(
	"two households have one name and a third arrives above them: the open one is left, and no other",
	[
		draws((h, has) =>
			(has("0") ? ["0", "1", "2"] : ["1", "2"]).map((id) =>
				Dialog(h, "Household", { button: ListRow(h, "Home") }, () => Button(h, "Leave", { runs: send(api.household.leave, { id }) })),
			),
		),
	],
	function* (page) {
		yield* page.presses("Home", 1);
		yield* page.happens("0");
		yield* page.presses("Leave");
		expect(page.calls()).toStrictEqual([["household.leave", { id: "2" }]]);
	},
);

it("a note arrives in a list of the newest three: the open dialog keeps its row and what was typed", [draws(editNote)], function* (page) {
	yield* page.presses("Edit", 1);
	yield* page.types("Name", "Cabin");
	yield* page.happens("new");
	expect(page.open()).toStrictEqual(["Edit note"]);
	yield* page.presses("Save");
	expect(page.calls()).toStrictEqual([["household.rename", { id: "b", name: "Cabin" }]]);
});

it(
	"a menu opens the dialog of one of its items, which keeps its row and gives the focus back to the menu's button",
	[draws(renameInMenu)],
	function* (page) {
		yield* page.presses("More about b");
		yield* page.presses("Rename");
		yield* page.types("Name", "Cabin");
		yield* page.happens("new");
		expect([page.open(), page.value({ label: "Name" })]).toStrictEqual([["Rename"], "Cabin"]);
		yield* page.presses("Cancel");
		expect([page.open(), page.focused()]).toStrictEqual([[], "More about b"]);
	},
);

it(
	"the record of an open sheet is renamed, a row arrives above it and another sheet appears",
	[
		draws((h, has) => [
			has("invite") && Dialog(h, "Invite", { button: Button(h, "Invite") }, () => "By mail"),
			...(has("row") ? ["0", "1"] : ["1"]).map((id) => {
				const name = has("renamed") ? "Lake" : "Home";
				return Dialog(h, `About ${name}`, { button: Button(h, name).key(id) }, (close) =>
					Rename(h, { onEmit: { Saved: () => close }, props: { id, name } }),
				);
			}),
		]),
	],
	function* (page) {
		yield* page.presses("Home");
		yield* page.types("Name", "Cabin");
		for (const what of ["invite", "row"]) {
			yield* page.happens(what);
			expect([page.open(), page.value({ label: "Name" })]).toStrictEqual([["About Home"], "Cabin"]);
		}
		yield* page.happens("renamed");
		expect([page.open(), page.value({ label: "Name" })]).toStrictEqual([["About Lake"], "Cabin"]);
	},
);

it(
	"a search in one of two equal dialogs changes what it holds, and it stays open",
	[
		draws((h, has) =>
			["mon", "tue"].map((day) =>
				Dialog(h, "Add", { button: Button(h, "Add") }, () =>
					(day === "tue" && has("searched") ? ["soup"] : ["rice", "stew"]).map((meal) =>
						Button(h, meal).on("click", says(`${meal} on ${day}`, { id: day + meal })),
					),
				),
			),
		),
	],
	function* (page) {
		yield* page.presses("Add", 1);
		yield* page.happens("searched");
		yield* page.presses("soup");
		expect([page.open(), page.told()]).toStrictEqual([["Add"], "searched,soup on tue"]);
	},
);

for (const [how, keyed] of [
	["with a key", true],
	["without one", false],
] as const) {
	it(
		`the row above an open dialog goes, for buttons ${how}`,
		[
			draws((h, has) =>
				["a", "b", "c"]
					.filter((id) => !has(id))
					.map((id) => {
						const button = ListRow(h, `Home ${id}`);
						return Dialog(h, "Household", { button: keyed ? button.key(id) : button }, () => `This is ${id}`);
					}),
			),
		],
		function* (page) {
			yield* page.presses("Home b");
			yield* page.happens("a");
			expect([page.open(), page.text("[role=dialog] .kit-popup-content")]).toStrictEqual([["Household"], "This is b"]);
		},
	);
}

it(
	"each close of a sheet in a sheet closes its own",
	[
		draws((h) =>
			Dialog(h, "Outer", { button: Button(h, "Open") }, (outer) =>
				Dialog(h, "Inner", { button: Button(h, "Deeper") }, (inner) => [
					Button(h, "Back").on("click", inner),
					Button(h, "Leave all").on("click", outer),
				]),
			),
		),
	],
	function* (page) {
		yield* page.presses("Open");
		yield* page.presses("Deeper");
		yield* page.presses("Back");
		expect(page.open()).toStrictEqual(["Outer"]);
		yield* page.presses("Deeper");
		yield* page.presses("Leave all");
		expect(page.open()).toStrictEqual([]);
	},
);

it(
	"a page draws again while a sheet slides out, and the sheet keeps its words until it is gone",
	[
		draws((h, has) =>
			Dialog(h, has("blocked") ? "Blocked" : "Dentist", { button: Button(h, "Open") }, (close) => [
				has("blocked") ? "Not free" : "On Monday",
				Button(h, "Done").on("click", close),
			]),
		),
	],
	function* (page) {
		const sliding = yield* page.slides();
		yield* page.presses("Open");
		yield* page.presses("Done");
		yield* page.happens("blocked");
		expect([page.text("[role=dialog] h1"), page.text("[role=dialog] .kit-popup-content")]).toStrictEqual(["Dentist", "On MondayDone"]);
		yield* sliding.ends;
		expect(page.exists("[role=dialog]")).toBe(false);
	},
);

it(
	"a button, a section and the help beside them have the same words, and each opens its own",
	[
		draws((h) =>
			Row(h).children(
				Button(h, "Abilities", { runs: send(api.queue.clear, {}) }),
				Details(h, "Abilities").children(h.p("Climbing")),
				Popover(h, "Abilities", { button: IconButton(h, "What they do", { icon: CircleQuestionMarkIcon }) }, () => [h.p("They grow with use")]),
			),
		),
	],
	function* (page) {
		yield* page.presses("What they do");
		expect(page.open()).toStrictEqual(["Abilities"]);
	},
);
