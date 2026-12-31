import { Effect, Schema, Stream } from "effect";
import type { jsonResponse } from "#json.ts";

export interface ListOptions {
	readonly arrayKey?: string;
}

export function decodePages<TSchema extends Schema.Constraint, E, R>(
	pages: Stream.Stream<ReturnType<typeof jsonResponse> & { readonly hasNext: boolean }, E, R>,
	schema: TSchema,
	{ arrayKey }: ListOptions = {},
) {
	const decode = Schema.decodeUnknownEffect(Schema.Array(schema));
	return pages.pipe(
		Stream.mapEffect((page) =>
			Effect.gen(function* () {
				const body = yield* page.decode(Schema.Unknown);
				const source =
					arrayKey === undefined ? body : (yield* Schema.decodeUnknownEffect(Schema.Record(Schema.String, Schema.Unknown))(body))[arrayKey];
				return { hasNext: page.hasNext, items: yield* decode(source) };
			}),
		),
	);
}
