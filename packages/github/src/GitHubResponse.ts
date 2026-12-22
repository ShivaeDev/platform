import type { Effect, Schema } from "effect";

// Named, because TypeScript writes the inferred type of `decode` into the declarations with an undeclared type parameter, which reads as `any`.
export interface GitHubResponse {
	readonly decode: <TSchema extends Schema.Constraint>(
		schema: TSchema,
	) => Effect.Effect<TSchema["Type"], Schema.SchemaError, TSchema["DecodingServices"]>;
}
