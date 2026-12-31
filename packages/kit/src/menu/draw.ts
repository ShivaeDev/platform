import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { contents } from "#contents.ts";
import type { Holding } from "#holding/Drawing.ts";
import { MenuBehavior, type MenuParts } from "#menu/Behavior.ts";
import { drawRows } from "#menu/drawRows.ts";
import type { Item, Row } from "#menu/rowsOf.ts";
import { drawnIn, placeIn } from "#naming/drawnIn.ts";
import type { Opener } from "#opening/Opener.ts";

interface Held<M> {
	readonly items: readonly Item<M>[];
	readonly names: readonly string[];
	readonly rows: readonly Row<M>[];
}

function popup<M>(h: Html.H<M>, menu: MenuParts, { names, rows }: Held<M>) {
	const list = menu.back(h.div.attr("role", "presentation")).children(drawRows(h, menu, rows, names));
	return menu.positioner(h.div.class("kit-menu-place")).children(menu.popup(h.div.class("kit-menu")).children(list));
}

export function drawMenu<M, R>(h: Html.H<M>, opener: Opener<M, R>, held: Held<M>, { running, tell }: Holding): View.Child<M, unknown> {
	const { items, names } = held;
	const place = placeIn("menu");
	function onPicked(value: string) {
		const { opens, press } = items[names.indexOf(value)] ?? {};
		const pressed = press?.(tell);
		if (pressed === undefined) {
			return undefined;
		}
		return opens === undefined ? tell({ _tag: "Pressed", press: pressed }) : tell({ _tag: "Opened", item: value, sends: pressed.does.sends });
	}
	return MenuBehavior(h, {
		onEmit: { Picked: ({ value }) => onPicked(value) },
		props: {
			items: items.map(({ checked, off, runs, words }, index) => ({
				checked,
				disabled: off || (running && runs),
				label: words,
				value: names[index] ?? "",
			})),
		},
		view: (menu) =>
			drawnIn(place, () =>
				contents(h).children(
					// Effect's own way to turn a menu off takes the focus from its button, and with it the words that say why.
					opener.elementAttrs["aria-disabled"] === "true"
						? opener
						: menu.trigger({ element: opener.attr("aria-busy", running ? "true" : undefined) }),
					menu.mounted && popup(h, menu, held),
				),
			),
	});
}
