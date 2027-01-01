import { Effect } from "effect";
import type { Model } from "effect/schema";
import { withDeleted } from "#deletedRows.ts";
import { declaredOwner } from "#owner.ts";
import { RepositoryModels } from "#RepositoryModels.ts";
import { sqlNameTransforms } from "#sqlNameTransforms.ts";

// Tells the host which model a repository is built on, and whose its rows are.
export const declareModel = Effect.fnUntraced(function* (
	model: Model.Any,
	table: string,
	{ keepsDeleted, row, same }: { readonly keepsDeleted: boolean; readonly row: readonly string[]; readonly same: readonly string[] | undefined },
) {
	const mark = yield* declaredOwner(table, model.fields);
	const names = yield* sqlNameTransforms;
	function storedName(name: string) {
		return names?.transformQueryNames?.(name) ?? name;
	}
	const models = yield* RepositoryModels;
	yield* models.declare({
		model,
		names: { row: row.map(storedName), same: same?.map(storedName) },
		owner: mark === undefined ? undefined : { ...mark, column: storedName(mark.field) },
		// A person's deleted rows are theirs as well, so their copy holds them and erasing the account takes them along.
		table: storedName(keepsDeleted ? withDeleted(table) : table),
	});
});
