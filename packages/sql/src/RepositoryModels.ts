import { Context, Effect, Layer } from "effect";
import type { Model } from "effect/schema";

export interface ModelOwner {
	readonly column: string;
	readonly device: boolean;
	readonly field: string;
}

export interface RepositoryModel {
	readonly model: Model.Any;
	readonly names: { readonly row: readonly string[]; readonly same: readonly string[] | undefined };
	readonly owner: ModelOwner | undefined;
	readonly table: string;
}

export interface OwnedModel extends RepositoryModel {
	readonly owner: ModelOwner;
}

// A host learns every model its repositories are built on while it builds them, before it serves a request, and reads back the ones a person owns.
export const RepositoryModels = Context.Reference<{
	readonly declare: (model: RepositoryModel) => Effect.Effect<void>;
	readonly every: Effect.Effect<readonly RepositoryModel[]>;
	readonly owned: Effect.Effect<readonly OwnedModel[]>;
}>("@shivaedev/sql/RepositoryModels", { defaultValue: () => ({ declare: () => Effect.void, every: Effect.succeed([]), owned: Effect.succeed([]) }) });

// Keyed by model and table, so building one repository twice keeps one entry while two models over one table, or one
// model over two tables, keep both.
export const collectRepositoryModels = Layer.sync(RepositoryModels, () => {
	const declared = new Map<Model.Any, Map<string, RepositoryModel>>();
	const every: RepositoryModel[] = [];
	return RepositoryModels.of({
		declare: (model) =>
			Effect.sync(() => {
				every.push(model);
				declared.set(model.model, new Map(declared.get(model.model)).set(model.table, model));
			}),
		every: Effect.sync(() => every),
		owned: Effect.sync(() =>
			[...declared.values()]
				.flatMap((tables) => [...tables.values()])
				.flatMap(({ owner, ...model }) => (owner === undefined ? [] : [{ ...model, owner }])),
		),
	});
});
