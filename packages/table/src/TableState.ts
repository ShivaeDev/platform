import { Schema } from "effect";

export const Sort = Schema.NullOr(Schema.Struct({ key: Schema.String, way: Schema.Literals(["down", "up"]) }));

export const TableState = Schema.Struct({
	// A list, because a column may be called `constructor`, which every record has already.
	filters: Schema.Array(Schema.Struct({ key: Schema.String, words: Schema.String })),
	open: Schema.Boolean,
	search: Schema.String,
	sort: Sort,
	ticked: Schema.Array(Schema.String),
});

export function wordsPicked({ filters }: typeof TableState.Type, key: string) {
	return filters.flatMap((each) => (each.key === key ? [each.words] : []));
}
