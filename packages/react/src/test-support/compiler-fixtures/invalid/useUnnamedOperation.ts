import { Schema } from "effect";
import { useCreate } from "#client/create.ts";
import { api } from "#test/compiler-fixtures/notes.ts";

const Draft = Schema.Struct({ title: Schema.String });

export function useUnnamedOperation() {
	return useCreate(
		{ run: (values: typeof Draft.Type) => api.create.run(values), runtime: api.create.runtime },
		{ fields: Draft, initialValues: { title: "" } },
	);
}
