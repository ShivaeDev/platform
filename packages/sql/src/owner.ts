import { Effect, Schema } from "effect";
import { isEncrypted } from "#encryptedKeys.ts";
import { OwnerFieldError } from "#repositoryCollection.ts";
import { serverOnlyStored } from "#serverOnly.ts";

const OWNER = "@shivaedev/sql/owner";
const DEVICE = "@shivaedev/sql/ownerDevice";

export interface OwnerOptions {
	// The row lets one of the person's devices or programs in, such as a phone that gets notifications. Identity deletes it when they get a new password.
	readonly device?: boolean;
}

export function owner<TSchema extends Schema.Top & Schema.ConstraintCodec<string | null, unknown, never, never>>(
	schema: TSchema,
	{ device = false }: OwnerOptions = {},
): TSchema["Rebuild"] {
	return schema.annotate({ [DEVICE]: device, [OWNER]: true });
}

// The model's one owner field, or undefined when it has none.
export const declaredOwner = Effect.fnUntraced(function* (table: string, fields: Schema.Struct.Fields) {
	const marked = Object.entries(fields).filter(([, schema]) => Schema.resolveAnnotations(schema)?.[OWNER] === true);
	const [first] = marked;
	if (first === undefined) {
		return undefined;
	}
	if (marked.length > 1) {
		return yield* Effect.die(new OwnerFieldError({ fields: marked.map(([name]) => name), reason: "several", tableName: table }));
	}
	const [field, fieldSchema] = first;
	if (serverOnlyStored(fieldSchema) !== undefined) {
		return yield* Effect.die(new OwnerFieldError({ fields: [field], reason: "server-only", tableName: table }));
	}
	if (isEncrypted(fieldSchema)) {
		return yield* Effect.die(new OwnerFieldError({ fields: [field], reason: "encrypted", tableName: table }));
	}
	return { device: Schema.resolveAnnotations(fieldSchema)?.[DEVICE] === true, field };
});
