import { Option, type Schema } from "effect";
import { rejectedField } from "@shivaedev/errors/rejectedField.ts";
import type { Fields, Name, Path } from "#shape.ts";

export interface FieldRejection<TName extends string> {
	readonly field: TName | Path<TName>;
	readonly message: string;
}

export function fieldRejectionOf<TFields extends Fields>(schema: Schema.Struct<TFields>) {
	return (error: unknown): FieldRejection<Name<TFields>> | undefined => {
		function isName(name: string): name is Name<TFields> {
			return Object.hasOwn(schema.fields, name);
		}
		return Option.match(rejectedField(error), {
			onNone: () => undefined,
			onSome: ({ field, message }) => (isName(field) ? { field, message } : undefined),
		});
	};
}
