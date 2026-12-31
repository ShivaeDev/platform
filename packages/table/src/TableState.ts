import { Schema } from "effect";

export const TableState = Schema.Struct({
	filters: Schema.Record(Schema.String, Schema.Array(Schema.String)),
	open: Schema.Boolean,
	search: Schema.String,
	sort: Schema.NullOr(Schema.Struct({ name: Schema.String, way: Schema.Literals(["down", "up"]) })),
});
