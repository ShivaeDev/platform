import { Group } from "@shivaedev/kit/Group.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { titled, wordsOf } from "#ui/draw/words.ts";
import type { PickPlan } from "#ui/schema/Plan.ts";
import { itemsIn } from "#ui/schema/valuesIn.ts";
import { columnsOf } from "#ui/sheet/columnsOf.ts";
import { SheetField } from "#ui/sheet/Field.ts";
import { rowPlan } from "#ui/sheet/rowPlan.ts";

export type ColumnsView = (row: never) => readonly unknown[];
const rowPlans = new WeakMap<PickPlan["ast"], ReturnType<typeof rowPlan>>();

// The rows of a file for a list. The form holds them, or why they can't be sent yet, and never keeps them on the device.
export function sheetField(drawing: Drawing, drawable: Drawable, { ast }: Pick<PickPlan, "ast">, view: ColumnsView) {
	const { drawn, form, h } = drawing;
	const { path, plan } = drawable;
	const row = rowPlans.get(ast) ?? rowPlan(ast);
	rowPlans.set(ast, row);
	drawn.files.set(path, !(plan.optional || plan.nullable));
	const wanted = { columns: columnsOf(row.plan, view), row };
	const refused = Object.fromEntries(form.wrong.flatMap(([at, words]) => (at.startsWith(`${path}.`) ? [[at.slice(path.length + 1), words]] : [])));
	drawn.reads.set(path, (rows) => `${itemsIn(rows).length} rows`);
	const held = form.heldAt(path);
	const said = wordsOf(drawing, drawable);
	// An open file says by itself why it can't be sent.
	const stops = said.error !== undefined && typeof held === "string";
	return Group(h, titled(drawing, drawable), stops ? { ...said, error: undefined } : said, (attributes) =>
		SheetField(h, {
			key: `${form.place}/${path}`,
			onEmit: { Holds: ({ value }) => ViewMessage.Filled({ fill: () => ({ [path]: value }) }) },
			props: {
				attributes,
				holds: held !== undefined,
				label: drawable.label,
				mayBeLeft: !drawn.files.get(path),
				refused,
				saving: form.saving,
				stops,
				wanted,
			},
		}),
	);
}
