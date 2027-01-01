import { expect } from "vitest";
import { send } from "@shivaedev/client/ui/send.ts";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { IconButton } from "#IconButton.ts";
import { Input } from "#Input.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { says } from "#test/saidPage.ts";
import { api } from "#test/uses/api.ts";

const { draws, it } = drawnStory;
const asks = { confirm: "Yes", description: "Gone", title: "Sure?" };

it(
	"the focus stays on a button whose words change with its press",
	[draws((h, has) => IconButton(h, has("shown") ? "Hide" : "Show", { icon: TrashIcon }).on("click", says("shown")))],
	function* (page) {
		yield* page.presses("Show");
		expect(page.focused()).toBe("Hide");
	},
);

for (const [how, question] of [
	["at once", false],
	["after a question", asks],
] as const) {
	it(
		`the focus stays on a button that is off after its press, ${how}`,
		[draws((h, has) => Button(h, "Learn", { asks: question, disabled: has("learned") && "40 more" }).on("click", says("learned")))],
		function* (page) {
			yield* page.presses("Learn");
			if (question !== false) {
				yield* page.presses("Yes");
			}
			expect([page.focused(), page.told()]).toStrictEqual(["Learn", "learned"]);
		},
	);
}

it(
	"a row that is deleted takes its button along, and the focus goes to the next one",
	[
		draws((h, has) =>
			["a", "b", "c"]
				.filter((id) => !has(id))
				.map((id) => h.li.key(id).children(Button(h, `Delete ${id}`, { asks, onDone: says(id), runs: send(api.queue.remove, { id }) }))),
		),
	],
	function* (page) {
		yield* page.presses("Delete b");
		yield* page.presses("Yes");
		expect(page.focused()).toBe("Delete c");
		yield* page.presses("Delete c");
		yield* page.presses("Yes");
		expect(page.focused()).toBe("Delete a");
	},
);

it(
	"what is deleted leads to another page, and no field there takes the focus",
	[
		draws((h, has) =>
			has("deleted")
				? Input(h, "New note")
				: h.div(Button(h, "Delete", { asks, onDone: says("deleted"), runs: send(api.queue.remove, { id: "a" }) }), Button(h, "Back")),
		),
	],
	function* (page) {
		yield* page.presses("Delete");
		yield* page.goesTo("/notes");
		yield* page.presses("Yes");
		expect([page.told(), page.focused()]).toStrictEqual(["deleted", "nothing"]);
	},
);

it(
	"a page stops drawing an open dialog, and is there again with the focus where it was",
	[
		draws((h, has) => [
			Button(h, "Open").on("click", says("open")),
			has("open") && !has("later") && Dialog(h, "Note", { onClose: says("closed") }, () => Input(h, "Title")),
		]),
	],
	function* (page) {
		yield* page.presses("Open");
		expect(page.open()).toStrictEqual(["Note"]);
		yield* page.happens("later");
		expect([page.open(), page.focused(), page.exists("[inert]"), page.scrolls()]).toStrictEqual([[], "Open", false, true]);
	},
);

it(
	"one dialog of a page follows another, and the focus finds its way back to the start",
	[
		draws((h, has) => [
			Button(h, "Menu").on("click", says("menu")),
			has("menu") && !has("settings") && Dialog(h, "Pages", { onClose: says("shut") }, () => Button(h, "Settings").on("click", says("settings"))),
			has("settings") && !has("shut") && Dialog(h, "Settings", { onClose: says("shut") }, (close) => Button(h, "Done").on("click", close)),
		]),
	],
	function* (page) {
		yield* page.presses("Menu");
		yield* page.presses("Settings");
		expect(page.open()).toStrictEqual(["Settings"]);
		yield* page.presses("Done");
		expect([page.open(), page.focused()]).toStrictEqual([[], "Menu"]);
	},
);

it(
	"in Safari, which focuses no button that is pressed, each dialog gives the focus back to the button that opened it",
	[
		draws((h, has) => [
			Button(h, "Menu").on("click", says("menu")),
			has("menu")
				&& !has("shut")
				&& Dialog(h, "Pages", { onClose: says("shut") }, () => [
					Input(h, "Title"),
					Button(h, "Settings").on("click", says("settings")),
					has("settings") && !has("done") && Dialog(h, "Settings", { onClose: says("done") }, () => "Nothing to set"),
				]),
		]),
	],
	function* (page) {
		yield* page.pressesInSafari("Menu");
		yield* page.pressesInSafari("Settings");
		yield* page.typesKey("Escape");
		expect([page.open(), page.focused()]).toStrictEqual([["Pages"], "Settings"]);
		yield* page.typesKey("Escape");
		expect([page.open(), page.focused()]).toStrictEqual([[], "Menu"]);
	},
);
