import { Data, Effect, Order, type Schema } from "effect";
import { declaredBuckets } from "@shivaedev/changes/buckets.ts";

export interface RepositoryCollection {
	readonly bucket: Readonly<Record<string, unknown>>;
	readonly name: string;
}

// A table that the client reads is named by the collection of its model file, and any other by its name.
export type AnyTable = string | RepositoryCollection;
export type NameOf<TTable extends AnyTable> = TTable extends { readonly name: infer TName extends string } ? TName : Extract<TTable, string>;

export function nameOf(table: AnyTable) {
	return typeof table === "string" ? table : table.name;
}

// A model and options that disagree are the application's bug, which no caller can act on, so building a repository dies with
// these errors rather than failing with them, and no operation that builds one carries them in its error channel.
export class BucketRegistrationError extends Data.TaggedError("BucketRegistrationError")<{
	readonly tableName: string;
	readonly collectionName: string | undefined;
	readonly modelFields: readonly string[];
	readonly collectionFields: readonly string[];
	readonly invalidFields: readonly string[];
}> {
	override get message() {
		const registration = `Bucket registration for ${this.tableName}`;
		if (this.invalidFields.length > 0) {
			return `${registration}: fields ${JSON.stringify(this.invalidFields)} must decode to strings, numbers or absent values`;
		}
		if (this.collectionName === undefined) {
			return `${registration}: model bucket fields ${JSON.stringify(this.modelFields)} need a collection as the repository's table in place of its name: one named "${this.tableName}" with exactly those bucket fields`;
		}
		return `${registration}: collection bucket fields ${JSON.stringify(this.collectionFields)} must equal model bucket fields ${JSON.stringify(this.modelFields)}`;
	}
}

export class ServerOnlyKeyError extends Data.TaggedError("ServerOnlyKeyError")<{
	readonly tableName: string;
	readonly fields: readonly string[];
}> {
	override get message() {
		return `Repository for ${this.tableName}: server-only fields ${JSON.stringify(this.fields)} cannot be an ID column or a bucket, because their values would be announced as change keys; key the table by another column`;
	}
}

export class EncryptedKeyError extends Data.TaggedError("EncryptedKeyError")<{
	readonly tableName: string;
	readonly fields: readonly string[];
}> {
	override get message() {
		return `Repository for ${this.tableName}: encrypted fields ${JSON.stringify(this.fields)} cannot be an ID column, a bucket or a conflict column, because every write seals them under a fresh random nonce, so equal values never match; key the table by another column`;
	}
}

export class OwnerFieldError extends Data.TaggedError("OwnerFieldError")<{
	readonly tableName: string;
	readonly fields: readonly string[];
	readonly reason: "encrypted" | "several" | "server-only";
}> {
	override get message() {
		const repository = `Repository for ${this.tableName}`;
		return this.reason === "several"
			? `${repository}: owner fields ${JSON.stringify(this.fields)} each claim the row's person; mark exactly one field as owner`
			: `${repository}: owner field ${JSON.stringify(this.fields)} is ${this.reason}, but it must decode to the plain user id that selects a person's rows for export and erasure`;
	}
}

export const validateRepositoryCollection = Effect.fnUntraced(function* (
	fields: Schema.Struct.Fields,
	options: { readonly tableName: string; readonly collection?: RepositoryCollection },
) {
	const buckets = declaredBuckets(fields);
	const invalidFields = buckets
		.filter(({ supported }) => !supported)
		.map(({ field }) => field)
		.sort(Order.String);
	const modelFields = buckets.map(({ field }) => field).sort(Order.String);
	const collectionFields = Object.keys(options.collection?.bucket ?? {}).sort(Order.String);
	if (
		invalidFields.length === 0
		&& ((options.collection === undefined && modelFields.length === 0)
			|| (options.collection !== undefined
				&& modelFields.length === collectionFields.length
				&& modelFields.every((field, index) => field === collectionFields[index])))
	) {
		return;
	}
	return yield* Effect.die(
		new BucketRegistrationError({
			collectionFields,
			collectionName: options.collection?.name,
			invalidFields,
			modelFields,
			tableName: options.tableName,
		}),
	);
});
