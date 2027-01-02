import type { View } from "effect/ui";
import { SortableList } from "effect/ui/kit";
import { GripVerticalIcon } from "@shivaedev/icon/GripVerticalIcon.ts";
import { PlusIcon } from "@shivaedev/icon/PlusIcon.ts";
import { Undo2Icon } from "@shivaedev/icon/Undo2Icon.ts";
import { XIcon } from "@shivaedev/icon/XIcon.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Group } from "@shivaedev/kit/Group.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import { inRow } from "@shivaedev/kit/naming/inRow.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { sayMove } from "@shivaedev/kit/sorting/sayMove.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { readsRows } from "#ui/draw/readsRows.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { errorAt, inSentence, inside, titled, wordsOf } from "#ui/draw/words.ts";
import { wordsInRow } from "#ui/draw/wordsInRow.ts";
import { goneLast } from "#ui/schema/goneRows.ts";
import type { Common, RowsPlan } from "#ui/schema/Plan.ts";
import { keyOf, rowsIn, withMoved } from "#ui/schema/rows.ts";

type DrawRow = (drawing: Drawing, path: string, at: number) => View.Children<ViewMessage, never> | View.Content<ViewMessage> | null;

export interface Rows {
	readonly one: string;
	readonly plan: Common & RowsPlan;
}

export function rowsField(drawing: Drawing, drawable: Drawable, { one, plan }: Rows, drawRow: DrawRow): View.Content<ViewMessage> {
	const { drawn, form, h } = drawing;
	const { path } = drawable;
	const draft = form.draftAt(path);
	const held = rowsIn(draft);
	const gone = goneLast(draft);
	drawn.rows.add(path);
	drawn.reads.set(path, readsRows(drawing, path, { one, plan }));
	// The sorted list runs its view later than the form looks at what stands on the screen, so the rows are drawn before it.
	const rows = held.map((each, at) => {
		const key = keyOf(each);
		const label = `${one} ${at + 1}`;
		const place = `${path}.${key}`;
		const row = inside(drawing, label);
		drawn.names.set(place, row);
		drawn.rows.add(place);
		const error = errorAt(drawing, place);
		const contents = inRow(place, () =>
			Stack(h)
				.attr("data-wrong", error === undefined ? undefined : "true")
				.children(
					drawRow({ ...drawing, row }, place, at),
					error !== undefined && h.p.class("kit-error").attr("id", h.id("row", place)).children(error),
				),
		);
		const removes = form.removes(IconButton(h, `Remove ${inSentence(label)}`, { icon: XIcon, size: "sm" }), path, key);
		return { contents, error, key, label, place, removes };
	});
	// It stands where the row stood, so that whoever removed it stays there: under the finger, and one Tab before the next row.
	const room = rows.length < plan.most && !drawn.full.has(path) && !drawing.readOnly;
	const putBack =
		gone !== undefined
		&& rows.length < plan.most
		&& h.li
			.key("gone")
			.children(form.putsBack(Button(h, `Put back ${inSentence(one)} ${gone.at + 1}`, { icon: Undo2Icon, size: "sm", variant: "ghost" }), path));
	const sorted = SortableList(h, {
		key: path,
		onEmit: ({ from, to }) => ViewMessage.Filled({ fill: { also: {}, path, value: withMoved(draft, from, to) } }),
		props: { items: rows.map(({ key }) => key) },
		view: ({ announcement, handle, item, list, status }) => {
			function drawItem({ contents, error, key, label, place, removes }: (typeof rows)[number]) {
				const grip = h.button.class("kit-grip").attrs({ "aria-label": `Move ${inSentence(label)}`, "data-swipe-ignore": "" });
				return item({ element: h.li.class("kit-form-item"), id: key }).children(
					form
						.row(h.div.class("kit-form-row"), place)
						.attrs({ "aria-describedby": error === undefined ? undefined : h.id("row", place), "aria-label": label })
						.children(
							h.div
								.class("kit-form-row-head")
								.children(
									h.span.children(label),
									rows.length > 1
										&& plan.table === undefined
										&& !drawing.readOnly
										&& handle({ element: grip, id: key }).children(GripVerticalIcon(h)),
									!drawing.readOnly && removes,
								),
							contents,
						),
				);
			}
			return h.div.class("kit-form-sorted").children(
				list(h.ol.class("kit-form-rows kit-sorted").attr("role", "list")).children(
					rows.slice(0, gone?.at).map(drawItem),
					putBack,
					gone !== undefined && rows.slice(gone.at).map(drawItem),
				),
				status(h.p.class("kit-hidden").attr("data-moves", "")).children(
					announcement
						&& sayMove(
							rows.map(({ key, label, place }) => [key, wordsInRow(drawing, place) ?? (key === announcement.id ? `This ${inSentence(one)}` : label)]),
							announcement,
						),
				),
			);
		},
	});
	return Group(h, titled(drawing, drawable), wordsOf(drawing, drawable), () => [
		(rows.length > 0 || putBack !== false) && sorted,
		room && form.adds(Button(h, `Add ${inSentence(one)}`, { icon: PlusIcon, size: "sm", variant: "outline" }), path),
	]).attr("data-field", path);
}
