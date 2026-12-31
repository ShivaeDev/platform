import { Popover } from "effect/ui/kit";
import { expect } from "vitest";
import { send } from "@shivaedev/client/ui/send.ts";
import { EllipsisIcon } from "@shivaedev/icon/EllipsisIcon.ts";
import { Table } from "@shivaedev/table/Table.ts";
import { Button } from "#Button.ts";
import { Choices } from "#Choices.ts";
import { IconButton } from "#IconButton.ts";
import { Menu } from "#Menu.ts";
import { asks, namesOf, removes } from "#test/answers.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { type SaidView, says } from "#test/saidPage.ts";
import { api } from "#test/uses/api.ts";

const { draws, it } = drawnStory;

// Nothing about these rows is said to the kit but what their buttons show, ask and send.
const LISTS: readonly (readonly [what: string, does: unknown, view: SaidView])[] = [
	[
		"with a key",
		{ id: "drop b" },
		(h, has) => h.ul(namesOf(has).map((id) => h.li.key(id).children(Button(h, "Drop", { asks: asks(`Drop ${id}?`), runs: removes(`drop ${id}`) })))),
	],
	[
		"whose message is made by a function",
		"a leaves,drop b",
		(h, has) =>
			h.ul(namesOf(has).map((id) => h.li.key(id).children(Button(h, "Drop", { asks: asks(`Drop ${id}?`) }).on("click", () => says(`drop ${id}`))))),
	],
	[
		"whose message carries the record",
		"a leaves,drop b",
		(h, has) =>
			h.ul(
				namesOf(has).map((id) =>
					h.li.key(id).children(Button(h, "Drop", { asks: asks(`Drop ${id}?`) }).on("click", says(`drop ${id}`, { note: { id } }))),
				),
			),
	],
	[
		"that is a sorted table",
		{ id: "drop b" },
		(h, has) =>
			Table(
				h,
				namesOf(has).map((id) => ({ id, name: has("b is renamed") && id === "b" ? "0" : id })),
				{ label: "Notes" },
				(column) => [
					column.name("Name"),
					column("Do", ({ id }) => Button(h, "Drop", { asks: asks(`Drop ${id}?`), runs: removes(`drop ${id}`) }), {
						heading: "hidden",
					}),
				],
			),
	],
];

for (const [what, does, view] of LISTS) {
	it(`in a list ${what} the row above goes, and the open question stays with its own row`, [draws(view)], function* (page) {
		yield* page.presses("Drop", 1);
		yield* page.happens("a leaves");
		expect(page.open()).toStrictEqual(["Drop b?"]);
		yield* page.presses("Yes");
		expect([page.open(), page.calls().map(([, input]) => input), page.told()].flat()).toContainEqual(does);
	});
}

it("a table is sorted and a row is renamed while its question is open", [draws(LISTS[3]?.[2] ?? (() => []))], function* (page) {
	yield* page.presses("Drop", 1);
	yield* page.presses("Name");
	yield* page.presses("Name");
	yield* page.happens("b is renamed");
	expect(page.open()).toStrictEqual(["Drop b?"]);
	yield* page.presses("Yes");
	expect(page.calls()).toStrictEqual([["queue.remove", { id: "drop b" }]]);
});

it(
	"a number in the words of a button changes while its question is open",
	[draws((h, has) => Button(h, `Discard ${has("one more") ? 3 : 2} edits`, { asks: asks("Discard?"), runs: send(api.queue.clear, {}) }))],
	function* (page) {
		yield* page.presses("Discard 2 edits");
		yield* page.happens("one more");
		expect(page.open()).toStrictEqual(["Discard?"]);
	},
);

it(
	"another button appears before one whose question is open",
	[
		draws((h, has) => [
			has("a right") && Button(h, "Rename", { disabled: false }).on("click", says("renamed")),
			Button(h, "Leave", { asks: asks("Leave?"), runs: send(api.queue.clear, {}) }),
		]),
	],
	function* (page) {
		yield* page.presses("Leave");
		yield* page.happens("a right");
		expect(page.open()).toStrictEqual(["Leave?"]);
	},
);

it(
	"an item arrives in an open menu, and later while the question of another item is open",
	[
		draws((h, has) =>
			Menu(
				h,
				{ button: Button(h, "More") },
				["1", "2", "3"].filter((id) => id === "1" || has(id)).map((id) => Button(h, `Drop ${id}`, { asks: asks(`Drop ${id}?`), runs: removes(id) })),
			),
		),
	],
	function* (page) {
		yield* page.presses("More");
		yield* page.happens("2");
		expect(page.open()).toStrictEqual(["More"]);
		yield* page.presses("Drop 1");
		yield* page.happens("3");
		expect(page.open()).toStrictEqual(["Drop 1?"]);
	},
);

it(
	"a row arrives above an open menu whose items send more than the id of the row",
	[
		draws((h, has) =>
			h.ul(
				(has("new") ? ["new", "a", "b"] : ["a", "b"]).map((noteId) =>
					h.li.key(noteId).children(
						Menu(
							h,
							{ button: IconButton(h, "Move", { icon: EllipsisIcon }) },
							["work", "home"].map((folderId) => Button(h, folderId).on("click", says(`${noteId} to ${folderId}`, { folderId, noteId }))),
						),
					),
				),
			),
		),
	],
	function* (page) {
		yield* page.presses("Move", 1);
		yield* page.happens("new");
		expect(page.open()).toStrictEqual(["Move"]);
		yield* page.presses("home");
		expect(page.told()).toBe("new,b to home");
	},
);

it(
	"a row in `h.lazy` changes, and the rows that stay as they were keep their questions apart",
	[
		draws((h, has) => {
			function row(id: string, label: string) {
				return h.li.key(id).children(label, Button(h, "Drop", { asks: asks(`Drop ${id}?`), runs: removes(id) }));
			}
			return h.ul(
				["a", "b", "c"].map((id) => h.lazy((_, ...of: readonly [string, string]) => row(...of), id, id === "b" && has("new") ? "new" : id)),
			);
		}),
	],
	function* (page) {
		yield* page.happens("new");
		expect(page.text("li:nth-child(2)")).toContain("new");
		yield* page.presses("Drop", 1);
		expect(page.open()).toStrictEqual(["Drop b?"]);
	},
);

it(
	"a question stays in a part of Effect that draws again by itself",
	[
		draws((h, has) =>
			Popover(h, {
				onEmit: { RequestedClose: () => undefined, RequestedOpen: () => undefined, Settled: () => undefined },
				props: { open: false },
				view: () =>
					h.div(
						["a", "b"].map((id) => h.p(Button(h, "Drop", { asks: asks(`Drop ${id}?`) }).on("click", says(`drop ${id}`)))),
						has("later") && "later",
					),
			}),
		),
	],
	function* (page) {
		yield* page.presses("Drop", 1);
		yield* page.happens("later");
		expect(page.open()).toStrictEqual(["Drop b?"]);
		yield* page.presses("Yes");
		expect([page.open(), page.told()]).toStrictEqual([[], "later,drop b"]);
	},
);

it(
	"a person changes nothing about a bar of choices, and the question below it stays",
	[
		draws((h, has) => [
			Choices(
				h,
				"Which",
				[
					["a", "A"],
					["b", "B"],
				],
				{ onPick: (which) => says(which), value: has("b") ? "b" : "a" },
			),
			h.div(["one", "two"].map((id) => Button(h, "Drop", { asks: asks("Drop?") }).on("click", says(id)))),
			has("later") && h.p("later"),
		]),
	],
	function* (page) {
		yield* page.presses("Drop", 1);
		yield* page.happens("later");
		yield* page.presses("Yes");
		expect([page.open(), page.told()]).toStrictEqual([[], "later,two"]);
	},
);
