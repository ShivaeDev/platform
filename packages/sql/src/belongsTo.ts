import type { Schema } from "effect";
import { BELONGS } from "#markedColumns.ts";
import type { Mark } from "#WhoseColumn.ts";

// Marks the column with the list, group or coach a row belongs to. A list that names it says whose rows it reads, as one that names the owner does.
export function belongsTo<TSchema extends Schema.Top & Schema.ConstraintCodec<string | number | null, unknown, never, never>>(
	schema: TSchema,
): TSchema["Rebuild"] & Mark<"belongsTo">;
export function belongsTo(schema: Schema.Top): Schema.Top {
	return schema.annotate({ [BELONGS]: true });
}
