import { Effect, Layer } from "effect";
import { PersonalTokens } from "#PersonalTokens.ts";
import { TokenPrefix } from "#server/personal-tokens/Prefix.ts";
import { PersonalTokenRows } from "#server/personal-tokens/Rows.ts";
import { PersonalTokenStore } from "#server/personal-tokens/service.ts";
import { personalTokenTable } from "#server/personal-tokens/table.ts";

// The prefix starts every token of the app, so that people and secret scanners can tell what a stray one is.
export function personalTokens({ prefix }: { readonly prefix: `${string}_` }) {
	return {
		migrations: { components: [personalTokenTable], loader: Effect.succeed([]) },
		module: PersonalTokens,
		services: PersonalTokenStore.layer.pipe(Layer.provideMerge(PersonalTokenRows.layer), Layer.provide(Layer.succeed(TokenPrefix, prefix))),
	};
}
