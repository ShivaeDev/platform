import type { Cause, Effect, Schema } from "effect";
import type { Model } from "effect/schema";
import type { SqlError } from "effect/sql/SqlError";
import type { DefinedEntryRequired, DeleteFilter } from "#deleteFilter.ts";
import type { KeyColumn, KeyValue, PrimaryKey, VersionColumn } from "#PrimaryKey.ts";
import type { OptimisticConcurrencyError } from "#repository.ts";
import type { FindManyFilter } from "#repositoryFilter.ts";
import type { Queries } from "#repositoryQueries.ts";
import type { Column, Columns, Selected, Update, UpdateVoid, WholeRow } from "#repositoryUpdate.ts";
import type { WriteInput } from "#WriteInput.ts";

type Failure = SqlError | Schema.SchemaError;
type KeyServices<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = TModel["fields"][KeyColumn<TModel, TId>]["EncodingServices"];
type Deleted<TModel extends Model.Any> = Effect.Effect<void, Failure, TModel["fields"][keyof TModel["fields"]]["EncodingServices"]>;

interface Common<TModel extends Model.Any, TId extends PrimaryKey<TModel>> extends Queries<TModel> {
	readonly findById: (
		id: KeyValue<TModel, TId>,
	) => Effect.Effect<TModel["Type"], Failure | Cause.NoSuchElementError, TModel["DecodingServices"] | KeyServices<TModel, TId>>;
	readonly insert: (
		input: WriteInput<TModel["insert"]>,
	) => Effect.Effect<TModel["Type"], Failure, TModel["DecodingServices"] | TModel["insert"]["EncodingServices"]>;
	readonly insertVoid: (input: WriteInput<TModel["insert"]>) => Effect.Effect<void, Failure, TModel["insert"]["EncodingServices"]>;
}

export interface Repository<TModel extends Model.Any, TId extends PrimaryKey<TModel>> extends Common<TModel, TId> {
	readonly delete: ((id: KeyValue<TModel, TId>) => Effect.Effect<void, Failure, KeyServices<TModel, TId>>) &
		((where: DeleteFilter<TModel>) => Deleted<TModel>) &
		((where: FindManyFilter<TModel> & DefinedEntryRequired) => Deleted<TModel>);
	readonly update: Update<TModel, KeyColumn<TModel, TId>>;
	readonly updateVoid: UpdateVoid<TModel, KeyColumn<TModel, TId>>;
}

interface VersionedUpdate<TModel extends Model.Any, TRequired extends PropertyKey, A, R> {
	<TColumn extends Column<TModel, TRequired>>(
		input: Selected<TModel, TRequired, TColumn>,
		options: Columns<TColumn>,
	): Effect.Effect<A, Failure | OptimisticConcurrencyError, R>;
	(input: WholeRow<TModel>): Effect.Effect<A, Failure | OptimisticConcurrencyError, R>;
}

export interface VersionedRepository<TModel extends Model.Any, TId extends PrimaryKey<TModel>, TVersion extends VersionColumn<TModel, TId>>
	extends Common<TModel, TId> {
	readonly delete: (
		id: KeyValue<TModel, TId>,
		expectedVersion: number,
	) => Effect.Effect<void, Failure | OptimisticConcurrencyError, KeyServices<TModel, TId>>;
	readonly update: VersionedUpdate<
		TModel,
		KeyColumn<TModel, TId> | TVersion,
		TModel["Type"],
		TModel["update"]["EncodingServices"] | TModel["DecodingServices"]
	>;
	readonly updateVoid: VersionedUpdate<TModel, KeyColumn<TModel, TId> | TVersion, void, TModel["update"]["EncodingServices"]>;
}
