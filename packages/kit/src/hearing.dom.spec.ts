import { expect } from "vitest";
import { send } from "@shivaedev/client/ui/send.ts";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { IconButton } from "#IconButton.ts";
import { Input } from "#Input.ts";
import { Menu } from "#Menu.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { says } from "#test/saidPage.ts";
import { api } from "#test/uses/api.ts";
import { Households } from "#test/uses/Households.ts";

const { draws, it } = drawnStory;

it(
	"a press on what is off says why and does nothing, whatever it would have opened, sent or picked",
	[
		draws((h) => [
			h.form.on("submit", says("sent")).children(Input(h, "Name"), Button(h, "Send", { disabled: "Fill it in" }).attr("type", "submit")),
			Dialog(h, "Sheet", { button: Button(h, "Open", { disabled: "Not yet" }) }, () => "in it"),
			Menu(h, { button: Button(h, "More", { disabled: "Save it first" }) }, [Button(h, "Rename").on("click", says("renamed"))]),
			IconButton(h, "Remove all", { disabled: "Nothing to remove", icon: TrashIcon }).on("click", says("removed")),
		]),
	],
	function* (page) {
		for (const [name, why] of [
			["Send", "Fill it in"],
			["Open", "Not yet"],
			["More", "Save it first"],
			["Remove all", "Nothing to remove"],
		] as const) {
			yield* page.presses(name);
			expect([page.described(name), page.statuses(), page.open(), page.told()]).toStrictEqual([[why], [why], [], ""]);
			yield* page.typesKey("Escape");
		}
	},
);

it(
	"a menu says why an item is off, and its button waits for the item that runs",
	[
		draws((h) =>
			Menu(h, { button: Button(h, "More") }, [
				Button(h, "Archive", { disabled: "Only the owner can" }),
				Button(h, "Drop", { runs: send(api.queue.remove, { id: "a" }) }),
			]),
		),
	],
	function* (page) {
		page.serverHolds();
		yield* page.presses("More");
		expect(page.described("Archive")).toStrictEqual(["Only the owner can"]);
		yield* page.presses("Drop");
		expect(page.controls("More").map((each) => each.getAttribute("aria-busy"))).toStrictEqual(["true"]);
	},
);

it(
	"a button says that something opens, and a field speaks up when it fails",
	[
		draws((h, has) => [
			Dialog(h, "Sheet", { button: Button(h, "Open") }, () => "in it"),
			Input(h, "Code", { error: has("tried") ? "Not a code" : undefined }),
		]),
	],
	function* (page) {
		expect(page.controls("Open").map((each) => each.getAttribute("aria-haspopup"))).toStrictEqual(["dialog"]);
		yield* page.happens("tried");
		expect(page.alerts()).toStrictEqual(["Not a code"]);
	},
);

it(
	"two households of one name are told apart by who is in them",
	[
		draws((h) =>
			Households(h, {
				households: [
					{ id: "1", members: ["Ada"], name: "Home" },
					{ id: "2", members: ["Ben"], name: "Home" },
				],
			}),
		),
	],
	function* (page) {
		expect(page.described("Home")).toStrictEqual(["Ada", "Ben"]);
		yield* page.presses("Home", 1);
		expect(page.open()).toStrictEqual(["Household"]);
	},
);

it(
	"a button that sends its form asks before it does",
	[
		draws((h) =>
			h.form.on("submit", says("submitted")).children(
				Button(h, "Publish", { asks: { confirm: "Yes", description: "Everybody sees it", title: "Publish?" } })
					.attr("type", "submit")
					.on("click", says("published")),
			),
		),
	],
	function* (page) {
		yield* page.presses("Publish");
		expect([page.open(), page.told()]).toStrictEqual([["Publish?"], ""]);
		yield* page.presses("Yes");
		expect([page.open(), page.told()]).toStrictEqual([[], "published"]);
	},
);
