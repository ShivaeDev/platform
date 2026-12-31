import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { CheckIcon } from "@shivaedev/icon/CheckIcon.ts";
import type { MenuParts } from "#menu/Behavior.ts";
import type { Item, Row } from "#menu/rowsOf.ts";

function withReason<M>(h: Html.H<M>, id: string, said: View.Children<M, unknown>, why: string) {
	return [
		h.span(
			h.span
				.class("kit-menu-words")
				.attr("id", `${id}-words`)
				.children(...said),
			h.span.class("kit-menu-why").attr("id", `${id}-why`).children(why),
		),
	];
}

function drawItem<M>(h: Html.H<M>, menu: MenuParts, { checked, content = [], destructive, href, why, words }: Item<M>, value: string) {
	const id = h.id("menu-item", value);
	const look = h.div
		.class("kit-menu-item", destructive && "kit-menu-destructive")
		.attrs(why === undefined ? {} : { "aria-describedby": `${id}-why`, "aria-labelledby": `${id}-words` });
	// A box has its words beside it, and everything else has them inside.
	const said = checked === undefined ? content : [h.span(words)];
	const shown = why === undefined ? said : withReason(h, id, said, why);
	if (href !== undefined) {
		return menu.linkItem({ closeOnClick: true, element: h.a.class("kit-menu-item").attr("href", href), value }).children(...shown);
	}
	if (checked !== undefined) {
		return menu.checkboxItem({ element: look, value }).children(h.span.class("kit-menu-check").children(checked && CheckIcon(h)), ...shown);
	}
	return menu.item({ element: look, value }).children(...shown);
}

export function drawRows<M>(h: Html.H<M>, menu: MenuParts, rows: readonly Row<M>[], names: readonly string[]) {
	let at = 0;
	return rows.map((row, index) => {
		if (row !== "line") {
			at += 1;
			return drawItem(h, menu, row, names[at - 1] ?? "");
		}
		const divides = index > 0 && index < rows.length - 1 && rows[index - 1] !== "line";
		return divides && menu.separator(h.div.class("kit-menu-line").key(`line ${at}`));
	});
}
