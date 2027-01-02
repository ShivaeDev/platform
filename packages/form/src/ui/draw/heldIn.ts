import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { outward } from "#ui/schema/records.ts";
import { rowsIn } from "#ui/schema/rows.ts";

// What is no text stays with the control that made it while the schema refuses it, or nobody could repair it.
export function heldIn({ form }: Drawing, { path, plan }: Drawable): unknown {
	const value = form.valueAt(path, plan);
	if (plan.kind === "rows" && plan.table) {
		return outward(plan, value);
	}
	// The control sends all rows back, so it gets each one as it set it, also one that the schema refuses.
	if (plan.kind === "rows" && Array.isArray(value)) {
		return rowsIn(form.draftAt(path)).flatMap(({ from }) => (from === undefined ? [] : [from]));
	}
	return value === undefined && (plan.kind === "many" || plan.kind === "own") ? (form.draftAt(path) ?? undefined) : value;
}
