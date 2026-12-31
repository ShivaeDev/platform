import type { Cause, Effect, Schema } from "effect";
import type { Model } from "effect/schema";
import type { SqlError } from "effect/sql/SqlError";
import type { WriteToRows } from "#deleteFilter.ts";
import type { KeyValue, PrimaryKey, RowColumn, VersionColumn } from "#PrimaryKey.ts";
import type { OptimisticConcurrencyError } from "#repository.ts";
import type { Queries } from "#repositoryQueries.ts";
import type { Update, UpdateRow } from "#repositoryUpdate.ts";
import type { WriteInput } from "#WriteInput.ts";

type Failure = SqlError | Schema.SchemaError;
type KeyServices<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = TModel["fields"][RowColumn<TModel, TId>]["EncodingServices"];
type UpdateServices<TModel extends Model.Any> = TModel["update"]["EncodingServices"] | TModel["DecodingServices"];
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
	readonly delete: WriteToRows<TModel, KeyValue<TModel, TId>, Deleted<TModel>>;
	readonly update: Update<TModel, RowColumn<TModel, TId>, TModel["Type"], Failure, UpdateServices<TModel>>;
	readonly updateVoid: UpdateRow<TModel, RowColumn<TModel, TId>, void, Failure, TModel["update"]["EncodingServices"]>;
}

export interface VersionedRepository<TModel extends Model.Any, TId extends PrimaryKey<TModel>, TVersion extends VersionColumn<TModel, TId>>
	extends Common<TModel, TId> {
	readonly delete: (
		id: KeyValue<TModel, TId>,
		expectedVersion: number,
	) => Effect.Effect<void, Failure | OptimisticConcurrencyError, KeyServices<TModel, TId>>;
	readonly update: UpdateRow<TModel, RowColumn<TModel, TId> | TVersion, TModel["Type"], Failure | OptimisticConcurrencyError, UpdateServices<TModel>>;
	readonly updateVoid: UpdateRow<
		TModel,
		RowColumn<TModel, TId> | TVersion,
		void,
		Failure | OptimisticConcurrencyError,
		TModel["update"]["EncodingServices"]
	>;
}
