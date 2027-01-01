import { Effect } from "effect";
import type { Model } from "effect/schema";
import { defineRepository } from "#defineRepository.ts";
import type { CheckedOptions, TableOptions } from "#tableOptions.ts";
import type { SaysWhatTheGroupLoses } from "#WhoseColumn.ts";

// A story builds its repositories without naming each.
export function makeRepository<TModel extends Model.Any & { readonly identifier: string }, const TOptions extends TableOptions<TModel>>(
	model: TModel & SaysWhatTheGroupLoses<TModel>,
	options: CheckedOptions<TModel, TOptions>,
) {
	const repository = defineRepository<TModel, TOptions>(model, options);
	return Effect.provide(repository, repository.layer);
}
