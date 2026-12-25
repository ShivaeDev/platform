import { Context, Effect, Schema, SchemaGetter } from "effect";
import { expectTypeOf } from "vitest";
import { GitHub } from "#github/service.ts";

class DecoderPrefix extends Context.Service<DecoderPrefix, string>()("@shivaedev/github/types/DecoderPrefix") {}
const WithService = Schema.String.pipe(
	Schema.decodeTo(Schema.String, {
		decode: SchemaGetter.transformEffect((value: string) => Effect.map(DecoderPrefix, (prefix) => prefix + value)),
		encode: SchemaGetter.passthrough(),
	}),
);
const ListItem = Schema.Struct({ value: Schema.String }).pipe(
	Schema.decodeTo(Schema.String, {
		decode: SchemaGetter.transformEffect((value: { readonly value: string }) => Effect.map(DecoderPrefix, (prefix) => `${prefix}${value.value}`)),
		encode: SchemaGetter.transform((value: string) => ({ value })),
	}),
);
const readWithService = Effect.flatMap(GitHub, (github) => github.read("/item").pipe(Effect.flatMap((response) => response.decode(WithService))));
const writeWithService = Effect.flatMap(GitHub, (github) =>
	github.write("POST", "/items", { title: "New" }).pipe(Effect.flatMap((response) => response.decode(WithService))),
);
const graphqlWithService = Effect.flatMap(GitHub, (github) =>
	github.graphql("query { viewer { login } }", {}).pipe(Effect.flatMap((response) => response.decode(WithService))),
);
expectTypeOf<Effect.Services<typeof graphqlWithService>>().toEqualTypeOf<Context.Service.Identifier<typeof GitHub> | DecoderPrefix>();
expectTypeOf<Effect.Success<typeof graphqlWithService>>().toEqualTypeOf<{ data: string; errors: ReadonlyArray<{ readonly message: string }> }>();
expectTypeOf<Effect.Services<typeof readWithService>>().toEqualTypeOf<Context.Service.Identifier<typeof GitHub> | DecoderPrefix>();
expectTypeOf<Effect.Services<typeof writeWithService>>().toEqualTypeOf<Context.Service.Identifier<typeof GitHub> | DecoderPrefix>();

const bounded = Effect.flatMap(GitHub, (github) => github.listBounded("/items", ListItem, 2, { onDecodeError: "skip" }));
expectTypeOf<Effect.Services<typeof bounded>>().toEqualTypeOf<Context.Service.Identifier<typeof GitHub> | DecoderPrefix>();
expectTypeOf<Effect.Success<typeof bounded>>().toEqualTypeOf<{ items: (typeof ListItem.Type)[]; skipped: number; truncated: boolean }>();
