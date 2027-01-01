import { Effect, Schema } from "effect";
import { isEncrypted } from "#encryptedKeys.ts";
import { markedColumns, OWNER } from "#markedColumns.ts";
import { OwnerFieldError } from "#repositoryCollection.ts";
import { serverOnlyStored } from "#serverOnly.ts";
import type { GroupLosesIt, Mark } from "#WhoseColumn.ts";

const DEVICE = "@shivaedev/sql/ownerDevice";

export interface OwnerOptions {
	// The row lets one of the person's devices or programs in, such as a phone that gets notifications. Identity deletes it when they get a new password.
	readonly device?: boolean;
	readonly groupLosesIt?: true;
}

export function owner<TSchema extends Schema.Top & Schema.ConstraintCodec<string | null, unknown, never, never>>(
	schema: TSchema,
	options: OwnerOptions & { readonly groupLosesIt: true },
): TSchema["Rebuild"] & Mark<"owner"> & GroupLosesIt;
export function owner<TSchema extends Schema.Top & Schema.ConstraintCodec<string | null, unknown, never, never>>(
	schema: TSchema,
	options?: OwnerOptions,
): TSchema["Rebuild"] & Mark<"owner">;
export function owner(schema: Schema.Top, { device = false }: OwnerOptions = {}): Schema.Top {
	return schema.annotate({ [DEVICE]: device, [OWNER]: true });
}

// The model's one owner field, or undefined when it has none.
export const declaredOwner = Effect.fnUntraced(function* (table: string, fields: Schema.Struct.Fields) {
	const marked = markedColumns(fields, OWNER);
	const [field] = marked;
	const fieldSchema = field === undefined ? undefined : fields[field];
	if (field === undefined || fieldSchema === undefined) {
		return undefined;
	}
	if (marked.length > 1) {
		return yield* Effect.die(new OwnerFieldError({ fields: marked, reason: "several", tableName: table }));
	}
	if (serverOnlyStored(fieldSchema) !== undefined) {
		return yield* Effect.die(new OwnerFieldError({ fields: [field], reason: "server-only", tableName: table }));
	}
	if (isEncrypted(fieldSchema)) {
		return yield* Effect.die(new OwnerFieldError({ fields: [field], reason: "encrypted", tableName: table }));
	}
	return { device: Schema.resolveAnnotations(fieldSchema)?.[DEVICE] === true, field };
});
