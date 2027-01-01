import { Context, type Effect, Layer } from "effect";
import type { Model } from "effect/schema";
import type { RepositoryBuild } from "#encryptedKeys.ts";
import { markedColumns, OWNER, SHARED } from "#markedColumns.ts";
import { type AnyOptions, type RepositoryOf, repositoryOf } from "#repository.ts";
import { nameOf } from "#repositoryCollection.ts";
import type { CheckedOptions, TableOf, TableOptions } from "#tableOptions.ts";
import type { SaysWhatTheGroupLoses } from "#WhoseColumn.ts";

type NamedModel = Model.Any & { readonly identifier: string };
// A name that is only a string would stand in for the forgotten layer of every other table.
type Named<TName extends string> = string extends TName ? "a table whose name is not written out" : `table ${TName}`;
export type Table<TOptions> = Named<TableOf<TOptions>>;

export function defineRepository<TModel extends NamedModel, const TOptions extends TableOptions<TModel>>(
	model: TModel & SaysWhatTheGroupLoses<TModel>,
	options: CheckedOptions<TModel, TOptions>,
): Context.Service<Table<TOptions>, RepositoryOf<TModel, TOptions>> & {
	readonly layer: Layer.Layer<Table<TOptions>, never, Effect.Services<RepositoryBuild<TModel, unknown>>>;
};
export function defineRepository(model: NamedModel, options: AnyOptions): unknown {
	const { table, ...others } = options;
	const owners = new Set([...markedColumns(model.fields, OWNER), ...markedColumns(model.fields, SHARED)]);
	const columns = Object.keys(model.fields).map((name) => (owners.has(name) ? `${name} as owner` : name));
	const choices = Object.keys(others).length === 0 ? "" : ` ${JSON.stringify(others)}`;
	// Two repositories are one service only when they say the same. Otherwise the layer of one would stand in for the other, without its owner or the columns it does not know.
	const repository = Context.Service<unknown, unknown>(`table ${nameOf(table)} (${model.identifier} of ${columns.join(", ")}${choices})`);
	return Object.assign(repository, { layer: Layer.effect(repository)(repositoryOf(model, options)) });
}
