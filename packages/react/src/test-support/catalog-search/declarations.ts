import { Context, Data, Effect, Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";

export const catalogSearches = collection("catalog-searches", Schema.String);

// An outside catalog's timeout, raised as an undeclared failure the host words as an outage because a second search can succeed.
export class CatalogFailed extends Data.TaggedError("CatalogFailed")<{ readonly operation: string; readonly reason: string }> {
	readonly isRetryable = true;
}

export class Catalog extends Context.Service<Catalog, { readonly search: (text: string) => Effect.Effect<readonly string[], CatalogFailed> }>()(
	"@shivaedev/react/test/Catalog",
) {}

export const Search = query("search", {
	payload: { text: Schema.String },
	readPolicy: () => Effect.succeed(true),
	reads: ({ text }) => [catalogSearches.item(text)],
	*run({ text }) {
		return yield* (yield* Catalog).search(text);
	},
});

export const CatalogModule = defineModule({
	name: "catalog",
	operations: [Search],
	wire: { search: { rejections: {}, success: Schema.Array(Schema.String) } },
});
