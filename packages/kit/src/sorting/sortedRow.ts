import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { SortableList } from "effect/ui/kit";
import { GripVerticalIcon } from "@shivaedev/icon/GripVerticalIcon.ts";

interface Row<M, R> {
	readonly contents: View.Children<M, R>;
	readonly id: string;
	readonly name: string;
}

// In a sheet the grip moves its row, and not the sheet.
export function sortedRow<M, R>(
	h: Html.H<M>,
	{ handle, item }: Pick<Component.Headless.Parts<typeof SortableList>, "handle" | "item">,
	{ contents, id, name }: Row<M, R>,
) {
	const grip = h.button.class("kit-grip").attrs({ "aria-label": `Move ${name}`, "data-swipe-ignore": "" });
	return item({ element: h.li.class("kit-row"), id }).children(contents, handle({ element: grip, id }).children(GripVerticalIcon(h)));
}
