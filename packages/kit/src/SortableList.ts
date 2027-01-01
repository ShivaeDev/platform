import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { SortableList as Headless } from "effect/ui/kit";
import { standsAs } from "#adapters/standsAs.ts";
import { headed } from "#headed.ts";
import { inRow } from "#naming/inRow.ts";
import { nameOf } from "#naming/nameOf.ts";
import { type Contents, listOf } from "#opening/listOf.ts";
import { isDisabled, type Picking } from "#pressing/Pressing.ts";
import { picked } from "#pressing/picked.ts";
import { byId } from "#sorting/byId.ts";
import { inOrder } from "#sorting/inOrder.ts";
import { moved } from "#sorting/moved.ts";
import { sayMove } from "#sorting/sayMove.ts";
import { sortedRow } from "#sorting/sortedRow.ts";

type Order = readonly string[];

export type SortableListOptions<M, V, A, R, C> = Picking<M, readonly V[], A, R> & {
	readonly action?: C | undefined;
	readonly disabled?: boolean | string | undefined;
	// What tells a value from the others. `name` is what a person calls it.
	readonly id: (value: V) => number | string;
	readonly label?: "hidden" | undefined;
	readonly name: (value: V) => string;
};

// Values that somebody puts in order: with a finger or a mouse by the grip, with a keyboard by pressing it. What a value looks like is drawn at
// the place where it stands.
// The whole list is what TypeScript infers, so a divider keeps its own word as its type: `[...order, "later", ...saved]`.
export function SortableList<
	M,
	const L extends readonly unknown[],
	const D extends Contents<M>,
	A = never,
	R = never,
	C extends View.Content<M, unknown> | undefined = undefined,
>(
	h: Html.H<M>,
	words: string,
	values: L,
	{ action, disabled, id, label, name, ...pick }: SortableListOptions<M, L[number], A, R, C>,
	draw: (value: L[number], at: number) => D,
) {
	const given = values.map((value: L[number]) => ({ id: `${id(value)}`, value }));
	const ids = given.map((row) => row.id);
	return headed(
		h,
		"kit-list",
		words,
		{ action, description: typeof disabled === "string" && disabled, label },
		picked<M, Order, A, R, View.Requirements<D>>(
			h,
			words,
			{ ...byId(pick, (order) => inOrder(given, order).map(({ value }) => value)), value: ids },
			[ids],
			({ busy, chosen, onPick }) => {
				const rows = inOrder(given, chosen ?? ids).map(({ id: row, value }, at) => ({
					contents: inRow(row, () => listOf<M, D>(draw(value, at))),
					id: row,
					name: name(value),
				}));
				const items = rows.map((row) => row.id);
				return standsAs(
					h,
					Headless(h, {
						onEmit: ({ from, to }) => onPick(moved(items, from, to)),
						props: { disabled: isDisabled({ disabled }), items },
						view: ({ announcement, handle, item, list, status }) =>
							h.div(
								list(h.ol.class("kit-list-rows kit-sorted"))
									.attr("aria-busy", busy)
									.children(rows.map((row) => sortedRow(h, { handle, item }, row))),
								status(h.p.class("kit-hidden")).children(
									announcement
										&& sayMove(
											rows.map((row) => [row.id, row.name]),
											announcement,
										),
								),
							),
					}),
					nameOf(h, { about: "", kind: "sort", said: "", words }),
				);
			},
		),
	);
}
