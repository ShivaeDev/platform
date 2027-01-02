import type { View } from "effect/ui";
import { Group as FieldGroup } from "@shivaedev/kit/Group.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import type { Offered } from "#ui/draw/Offered.ts";
import { readsTable } from "#ui/draw/readsTable.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { inside, wordsOf } from "#ui/draw/words.ts";
import { besideKeys, mayAllBeBlank } from "#ui/schema/entriesIn.ts";

type DrawEntry = (drawing: Drawing, key: unknown, word: string) => View.Children<ViewMessage, never> | View.Content<ViewMessage> | null;

// A field for each key that the page names, such as each day of the week, called by its word. Nobody adds or removes one.
export function entriesField(drawing: Drawing, drawable: Drawable, keys: Offered, drawEntry: DrawEntry): View.Content<ViewMessage> {
	const { drawn, h } = drawing;
	const { label, path, plan } = drawable;
	const row = inside(drawing, label);
	drawn.names.set(path, row);
	drawn.rows.add(path);
	drawn.entries.set(
		path,
		keys.map(([key]) => key),
	);
	if (plan.kind === "rows") {
		drawn.reads.set(path, readsTable(drawing, path, { keys, plan }));
	}
	const shape = besideKeys(plan);
	return FieldGroup(h, mayAllBeBlank(plan) && !drawing.readOnly ? `${label} (optional)` : label, wordsOf(drawing, drawable), () =>
		Stack(h)
			.class(`kit-form-part kit-form-table ${shape === undefined ? "" : `kit-form-${shape}`}`)
			.children(
				keys.map(([key, word = ""]) =>
					h.div
						.class("kit-form-entry")
						.key(String(key))
						.children(drawEntry({ ...drawing, row }, key, word)),
				),
			),
	);
}
