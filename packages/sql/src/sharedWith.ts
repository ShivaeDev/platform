import type { Schema } from "effect";
import { SHARED } from "#markedColumns.ts";
import type { Mark } from "#WhoseColumn.ts";

// Marks the column with the list, group or coach that may see the row. A list that names it says whose rows it reads, as one that names the owner does.
export function sharedWith<TSchema extends Schema.Top & Schema.ConstraintCodec<string | number | bigint | null, unknown, never, never>>(
	schema: TSchema,
): TSchema["Rebuild"] & Mark<"sharedWith">;
export function sharedWith(schema: Schema.Top): Schema.Top {
	return schema.annotate({ [SHARED]: true });
}
