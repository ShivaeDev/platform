import { Schema } from "effect";
import { useCreate } from "#client/create.ts";
import { api } from "#test/compiler-fixtures/notes.ts";

const Draft = Schema.Struct({ title: Schema.String });

export function useIncompleteInput() {
	return useCreate(api.update, { fields: Draft, initialValues: { title: "" }, input: ({ title }) => ({ id: 1, title }) });
}
