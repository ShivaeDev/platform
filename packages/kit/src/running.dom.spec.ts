import { expect } from "vitest";
import { NoticeCorner } from "@shivaedev/client/ui/noticeCorner.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { Input } from "#Input.ts";
import { Menu } from "#Menu.ts";
import { Popover } from "#Popover.ts";
import { removes } from "#test/answers.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { says } from "#test/saidPage.ts";
import { api } from "#test/uses/api.ts";
import { LearnInsight } from "#test/uses/LearnInsight.ts";
import { LeaveSpace } from "#test/uses/LeaveSpace.ts";

const { draws, it } = drawnStory;
const AWAY = "Something went wrong. Try again.";
const asks = { confirm: "Yes", description: "Gone", title: "Leave?" };
const clears = send(api.queue.clear, {});

it(
	"a button goes while its command runs: the command goes on, the corner tells its failure, and nobody hears `onDone`",
	[draws((h, has) => [!has("gone") && Button(h, "Leave", { asks, onDone: says("left"), runs: clears }), NoticeCorner(h, {})])],
	function* (page) {
		page.serverHolds();
		yield* page.presses("Leave");
		yield* page.presses("Yes");
		yield* page.happens("gone");
		page.serverFails();
		yield* page.serverAnswers();
		expect([page.told(), page.text()]).toStrictEqual(["gone", expect.stringContaining(AWAY)]);
	},
);

it("a person leaves the page while a command runs, and it goes on", [draws((h) => Button(h, "Add", { runs: removes("a") }))], function* (page) {
	page.serverHolds();
	yield* page.presses("Add");
	yield* page.leaves();
	expect([page.calls(), page.text()]).toStrictEqual([[["queue.remove", { id: "a" }]], ""]);
});

it("a failure is told in the question, and a second one is told again", [draws((h) => Button(h, "Leave", { asks, runs: clears }))], function* (page) {
	page.serverFails();
	yield* page.presses("Leave");
	yield* page.presses("Yes");
	const first = page.element("[role=alertdialog] [role=alert]");
	yield* page.presses("Yes");
	expect(page.alerts()).toStrictEqual([AWAY]);
	expect(page.element("[role=alertdialog] [role=alert]")).not.toBe(first);
	yield* page.presses("Cancel");
	yield* page.presses("Leave");
	expect(page.alerts()).toStrictEqual([]);
});

it(
	"a sheet stays while its button runs, so the answer finds the person where they were",
	[draws((h) => Dialog(h, "Mail", { button: Button(h, "Open") }, () => Button(h, "Send", { runs: clears })))],
	function* (page) {
		page.serverHolds();
		yield* page.presses("Open");
		yield* page.presses("Send");
		yield* page.presses("Close");
		expect(page.open()).toStrictEqual(["Mail"]);
		yield* page.serverAnswers();
		yield* page.presses("Close");
		expect(page.open()).toStrictEqual([]);
	},
);

it(
	"so does a popover, and what was typed is there after a failure",
	[draws((h) => Popover(h, "Name it", { button: Button(h, "Open") }, () => [Input(h, "Name"), Button(h, "Save", { runs: clears })]))],
	function* (page) {
		page.serverHolds();
		yield* page.presses("Open");
		yield* page.types("Name", "Cabin");
		yield* page.presses("Save");
		yield* page.typesKey("Escape");
		page.serverFails();
		yield* page.serverAnswers();
		expect([page.open(), page.value({ label: "Name" })]).toStrictEqual([["Name it"], "Cabin"]);
		yield* page.typesKey("Escape");
		expect(page.open()).toStrictEqual([]);
	},
);

it(
	"two buttons run the same command at once",
	[draws((h) => [Button(h, "One", { runs: removes("a") }), Button(h, "Two", { runs: removes("a") })])],
	function* (page) {
		page.serverHolds();
		yield* page.presses("One");
		yield* page.presses("Two");
		expect(page.calls().map(([name]) => name)).toStrictEqual(["queue.remove", "queue.remove"]);
	},
);

it(
	"a person says yes twice before the page draws again, and it is done once",
	[
		draws((h) => [
			LearnInsight(h, { cost: 4, insight: 25, label: "Herbs", onLearn: says("learned") }),
			LeaveSpace(h, { id: "s", members: 2, name: "Us", onLeft: says("left") }),
		]),
	],
	function* (page) {
		yield* page.presses("Herbs");
		yield* page.presses("Learn", 0, 2);
		yield* page.presses("Leave");
		yield* page.presses("Leave space", 0, 2);
		expect([page.told(), page.calls()]).toStrictEqual(["learned,left", [["spaces.leave", { id: "s" }]]]);
	},
);

it(
	"a person says no and then yes before the page draws again, and nothing is done",
	[draws((h) => LeaveSpace(h, { id: "s", members: 2, name: "Us", onLeft: says("left") }))],
	function* (page) {
		yield* page.presses("Leave");
		yield* page.pressesAll(...page.controls("Stay"), ...page.controls("Leave space"));
		expect([page.open(), page.calls()]).toStrictEqual([[], []]);
	},
);

it(
	"an item arrives in a menu between the press and the pick, and what was pressed is picked",
	[
		draws((h, has) => [
			Menu(h, { button: Button(h, "More") }, [
				has("new") && Button(h, "Winter").on("click", says("new winter")),
				Button(h, "Winter").on("click", says("old winter")),
			]),
			Button(h, "Arrive").on("click", says("new")),
		]),
	],
	function* (page) {
		const arrive = page.controls("Arrive");
		yield* page.presses("More");
		yield* page.pressesAll(...page.controls("Winter"), ...arrive);
		expect(page.told()).toBe("new,old winter");
	},
);

for (const [when, millis, stands, told] of [
	["at once is not for the row that moved below the finger", 100, false, "a"],
	["at once is for the neighbour when nothing moved", 100, true, "a,b"],
	["later is for the row that stands there now", 400, false, "a,b"],
] as const) {
	it(
		`a second tap ${when}`,
		[
			draws((h, has) =>
				["a", "b", "c"].filter((id) => !has(id)).map((id) => h.li.key(id).children(Button(h, `Drop ${id}`, { onDone: says(id), runs: removes(id) }))),
			),
		],
		function* (page) {
			yield* page.tapsTwice("Drop a", "Drop b", millis, stands);
			expect(page.told()).toBe(told);
		},
	);
}
