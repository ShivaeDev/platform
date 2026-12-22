import { Context, Effect, Schema, SchemaGetter, Stream } from "effect";
import { expectTypeOf } from "vitest";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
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

const refusal = { _tag: "PacingRefusal", retryAt: 120_000 } as const;
const pacing = { beforeRequest: () => Effect.fail(refusal) };
const pacedBounded = Effect.flatMap(GitHub, (github) => github.listBounded("/items", Schema.String, 2, { beforeRequest: pacing.beforeRequest }));
const rawPages = Effect.flatMap(GitHub, (github) => github.list("/items", pacing.beforeRequest)).pipe(Effect.flatMap(Stream.runCollect));
const decodedServicePages = Effect.flatMap(GitHub, (github) =>
	Effect.flatMap(github.list("/items"), (pages) =>
		Stream.runCollect(
			Stream.mapEffect(pages, (page) => {
				const decoded = page.decode(ListItem);
				expectTypeOf<Effect.Success<typeof decoded>>().toEqualTypeOf<typeof ListItem.Type>();
				expectTypeOf<Effect.Services<typeof decoded>>().toEqualTypeOf<DecoderPrefix>();
				return decoded;
			}),
		),
	),
);
const repositoryPages = Effect.flatMap(GitHub, (github) => github.listCommits("acme", "widgets", pacing)).pipe(Effect.flatMap(Stream.runCollect));
expectTypeOf<Extract<Effect.Error<typeof pacedBounded>, typeof refusal>>().toEqualTypeOf<typeof refusal>();
expectTypeOf<Extract<Effect.Error<typeof rawPages>, typeof refusal>>().toEqualTypeOf<typeof refusal>();
expectTypeOf<Effect.Services<typeof decodedServicePages>>().toEqualTypeOf<Context.Service.Identifier<typeof GitHub> | DecoderPrefix>();
expectTypeOf<Extract<Effect.Error<typeof repositoryPages>, typeof refusal>>().toEqualTypeOf<typeof refusal>();

const explicitSchema = Effect.flatMap(GitHub, (github) =>
	github.listBounded<typeof Schema.String>("/items", Schema.String, 2, {
		beforeRequest: () => Effect.fail(new ServiceUnavailable({ message: "budget spent" })),
	}),
);
expectTypeOf<Extract<Effect.Error<typeof explicitSchema>, ServiceUnavailable>>().toEqualTypeOf<ServiceUnavailable>();
