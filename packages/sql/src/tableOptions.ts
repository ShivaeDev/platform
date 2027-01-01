import type { Model } from "effect/schema";
import type { ConflictColumns } from "#conflictWrites.ts";
import type { IdColumn, KeyColumn, PrimaryKey, VersionOf } from "#PrimaryKey.ts";
import type { AnyTable, NameOf } from "#repositoryCollection.ts";

export interface TableOptions<TModel extends Model.Any> {
	readonly conflictColumns?: ConflictColumns<TModel>;
	readonly idColumn?: PrimaryKey<TModel>;
	readonly keepsDeleted?: true;
	readonly table?: AnyTable;
}
type OptionName = keyof TableOptions<Model.Any>;

type IsUnion<T, TWhole = T> = T extends unknown ? ([TWhole] extends [T] ? false : true) : never;

type Refusal<TModel extends Model.Any, TOptions, TName extends keyof TOptions> = TName extends OptionName
	? TName extends "keepsDeleted"
		? [VersionOf<TModel, IdOf<TModel, TOptions>>] extends [never]
			? never
			: "a table that counts its edits in version cannot keep deleted rows"
		: TName extends "conflictColumns"
			? "keepsDeleted" extends keyof TOptions
				? "a table that keeps deleted rows has no conflictColumns, because a deleted row does not count"
				: never
			: IsUnion<TOptions[TName]> extends true
				? "write one value here: the operations of the repository depend on it"
				: never
	: "no such option: there are table, idColumn, conflictColumns and keepsDeleted";
type Refused<TModel extends Model.Any, TOptions> = {
	[TName in keyof TOptions]: [Refusal<TModel, TOptions, TName>] extends [never] ? never : TName;
}[keyof TOptions];

type UnguardedVersion<TModel extends Model.Any, TId extends PrimaryKey<TModel>> =
	"version" extends Exclude<keyof TModel["fields"], KeyColumn<TModel, TId>>
		? [VersionOf<TModel, TId>] extends [never]
			? "version" extends keyof TModel["insert"]["Type"]
				? TModel["update"]["Type"] extends { readonly version?: number | bigint | null | undefined }
					? VersionSentence
					: never
				: VersionSentence
			: never
		: never;
type VersionSentence =
	'version counts no edits here: write Model.Field({ select: Schema.Int, update: Schema.Int, json: Schema.Int }), or Model.FieldExcept(["update"])(Schema.Int) when it is a fact about the row, or give a fact that an edit changes another name';

// The type that the options should have had, or never when they are right. The compiler prints it, so it is a sentence wherever it can be one.
// Every name of TableOptions itself may be missing. The compiler falls back to it after an option of a wrong type, and then says what is wrong with the value.
type Problem<TModel extends Model.Any, TOptions> = object extends TOptions
	? TOptions extends Record<string, never>
		? "name the table: give table, the name or the collection that the client reads"
		: TOptions & { readonly table: AnyTable }
	: [Refused<TModel, TOptions>] extends [never]
		? "table" extends keyof TOptions
			? "id" extends IdColumn<TModel> | ("idColumn" extends keyof TOptions ? "id" : never)
				? UnguardedVersion<TModel, IdOf<TModel, TOptions>>
				: "id" extends keyof TModel["fields"]
					? "an update names the row by its id: keep id in it, such as with Model.Field({ select: Schema.Int, update: Schema.Int, json: Schema.Int })"
					: "name the key: give idColumn, because this model has no id"
			: "name the table: give table, the name or the collection that the client reads"
		: {
				readonly [TName in keyof TOptions]: [Refusal<TModel, TOptions, TName>] extends [never] ? TOptions[TName] : Refusal<TModel, TOptions, TName>;
			};

export type CheckedOptions<TModel extends Model.Any, TOptions> = [Problem<TModel, TOptions>] extends [never]
	? TOptions
	: NoInfer<Problem<TModel, TOptions>>;

export type IdOf<TModel extends Model.Any, TOptions> = TOptions extends { readonly idColumn: infer TId extends PrimaryKey<TModel> }
	? TId
	: Extract<PrimaryKey<TModel>, "id">;
export type ConflictOf<TOptions> = TOptions extends { readonly conflictColumns: infer TConflict } ? TConflict : undefined;
export type KeepsOf<TOptions> = TOptions extends { readonly keepsDeleted: true } ? true : undefined;
export type TableOf<TOptions> = TOptions extends { readonly table: infer TTable extends AnyTable } ? NameOf<TTable> : string;
export type Accepted<TModel extends Model.Any, TOptions, TRepository> = [Problem<TModel, TOptions>] extends [never] ? TRepository : any;
