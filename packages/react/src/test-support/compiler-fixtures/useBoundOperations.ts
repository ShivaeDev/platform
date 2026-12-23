import { Effect, Schema } from "effect";
import { FieldFailure } from "@shivaedev/form/shape.ts";
import { useCreate } from "#client/create.ts";
import { useEditor } from "#client/editor.ts";
import { useAction } from "#client/resultState.ts";
import { api } from "#test/compiler-fixtures/notes.ts";

const query = api.get.query({ id: 1 });
const Draft = Schema.Struct({ title: Schema.Trim });

export function useBoundOperations() {
	const removed = useAction(api.remove, { onSuccess: () => undefined });
	const created = useCreate(api.create, { initialValues: { title: "" } });
	const edited = useEditor(api.update, { fixed: { id: 1 }, query });
	const loaded = useEditor(api.update, { fixed: { id: 1 }, loaded: { id: 1, title: "", version: 1, words: 0 }, query });
	const renamed = useEditor(api.rename, { fixed: { expectedVersion: 1, id: 1 }, query });
	const trimmed = useEditor(api.rename, { fields: Draft, fixed: { expectedVersion: 1, id: 1 }, query });
	const custom = useEditor(
		{ ...api.rename, run: (values: typeof Draft.Type) => api.rename.run({ expectedVersion: 1, id: 1, ...values }) },
		{ fields: Draft, query, values: (note) => ({ title: note.title.toUpperCase() }) },
	);
	const versioned = useEditor(api.rename, {
		fields: Draft,
		fixed: { id: 1 },
		input: (values) => ({ ...values, expectedVersion: 1 }),
		onSuccess: (note, { title }) => note.title === title,
		query,
	});
	const checked = useCreate(api.update, {
		fields: Draft,
		initialValues: { title: "" },
		input: ({ title }) =>
			title === "" ? Effect.fail(new FieldFailure({ message: "Name it", path: "title" })) : Effect.succeed({ id: 1, title, version: 1 }),
	});
	const retitled = useAction(api.retitle, { failures: { SubtitleRejected: (error, input) => ({ message: `${input.title}: ${error.message}` }) } });
	const quiet = useAction(api.retitle, { silent: true });
	const worded = useAction(api.retitle, { failures: { Conflict: () => ({ message: "Someone else saved first" }), SubtitleRejected: "message" } });
	const retitling = useEditor(api.retitle, {
		failures: { SubtitleRejected: (error) => ({ field: "title", message: error.message }) },
		fixed: { id: 1 },
		query,
	});
	return { checked, created, custom, edited, loaded, quiet, removed, renamed, retitled, retitling, trimmed, versioned, worded };
}
