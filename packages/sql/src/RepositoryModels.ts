import { Context, Effect, Layer } from "effect";
import type { Model } from "effect/schema";

export interface ModelOwner {
	readonly column: string;
	readonly device: boolean;
	readonly field: string;
}

export interface RepositoryModel {
	readonly model: Model.Any;
	readonly owner: ModelOwner | undefined;
	readonly table: string;
}

export interface OwnedModel extends RepositoryModel {
	readonly owner: ModelOwner;
}

// A host learns every model its repositories are built on while it builds them, before it serves a request, and reads back the ones a person owns.
export const RepositoryModels = Context.Reference<{
	readonly all: Effect.Effect<readonly RepositoryModel[]>;
	readonly declare: (model: RepositoryModel) => Effect.Effect<void>;
	readonly owned: Effect.Effect<readonly OwnedModel[]>;
}>("@shivaedev/sql/RepositoryModels", { defaultValue: () => ({ all: Effect.succeed([]), declare: () => Effect.void, owned: Effect.succeed([]) }) });

// Keyed by model and table, so building one repository twice keeps one entry while two models over one table, or one
// model over two tables, keep both.
export const collectRepositoryModels = Layer.sync(RepositoryModels, () => {
	const declared = new Map<Model.Any, Map<string, RepositoryModel>>();
	const all = Effect.sync(() => [...declared.values()].flatMap((tables) => [...tables.values()]));
	return RepositoryModels.of({
		all,
		declare: (entry) => Effect.sync(() => void declared.set(entry.model, new Map(declared.get(entry.model)).set(entry.table, entry))),
		owned: Effect.map(all, (models) => models.flatMap(({ model, owner, table }) => (owner === undefined ? [] : [{ model, owner, table }]))),
	});
});
