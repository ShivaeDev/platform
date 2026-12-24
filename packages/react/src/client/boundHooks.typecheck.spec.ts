import { Data, Effect, type Option, Schema } from "effect";
import { createElement } from "react";
import { expectTypeOf } from "vitest";
import { FieldFailure } from "@shivaedev/form/shape.ts";
import { useCreate } from "#client/create.ts";
import { useEditor } from "#client/editor.ts";
import { QueryView } from "#client/QueryView.ts";
import { type QueryState, useAction } from "#client/resultState.ts";
import { api, type Note, type SubtitleRejected } from "#test/compiler-fixtures/notes.ts";

const query = api.get.query({ id: 1 });
const row = { id: 1, title: "", version: 1, words: 0 };
const Draft = Schema.Struct({ title: Schema.Trim });

class NameRejected extends Data.TaggedError("NameRejected")<{ readonly field: "title"; readonly message: string }> {}
class StaleRejected extends Data.TaggedError("StaleRejected")<{ readonly field: "subtitle"; readonly message: string }> {}

export function useBoundOperations() {
	const removed = useAction(api.remove, { onSuccess: () => undefined });
	const created = useCreate(api.create, { initialValues: { title: "" } });
	const edited = useEditor(api.update, { fixed: { id: 1 }, query });
	const loaded = useEditor(api.update, { fixed: { id: 1 }, loaded: row, query });
	const renamed = useEditor(api.rename, { fixed: { expectedVersion: 1, id: 1 }, query });
	const trimmed = useEditor(api.rename, { fields: Draft, fixed: { expectedVersion: 1, id: 1 }, query });
	const shown = useEditor(api.rename, { fixed: { expectedVersion: 1, id: 1 }, keepText: true, row });
	expectTypeOf<undefined>().not.toExtend<typeof shown.form>();
	expectTypeOf(shown).not.toHaveProperty("query");
	const mapped = useEditor(api.rename, {
		fixed: { expectedVersion: 1, id: 1 },
		row: { ...row, title: null },
		values: ({ title }) => ({ title: title ?? "" }),
	});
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
	const { name, runtime } = api.create;
	function run(_: { readonly next?: string; readonly title: string }) {
		return Effect.void;
	}
	const optional = useCreate({ name, run, runtime }, { fields: Draft, initialValues: { title: "" } });
	const retitled = useAction(api.retitle, { failures: { SubtitleRejected: (error, input) => ({ message: `${input.title}: ${error.message}` }) } });
	const quiet = useAction(api.retitle, { silent: true });
	const worded = useAction(api.retitle, { failures: { Conflict: () => ({ message: "Someone else saved first" }), SubtitleRejected: "message" } });
	const retitling = useEditor(api.retitle, {
		failures: { SubtitleRejected: (error) => ({ field: "title", message: error.message }) },
		fixed: { id: 1 },
		query,
	});
	const renaming = useCreate(api.retitle, { failures: { SubtitleRejected: "message" }, initialValues: { id: 1, title: "" } });
	expectTypeOf(created.created).toEqualTypeOf<Option.Option<typeof Note.Type>>();
	expectTypeOf(retitling.query.data).toEqualTypeOf<Option.Option<typeof Note.Type>>();
	return {
		checked,
		created,
		custom,
		edited,
		loaded,
		mapped,
		optional,
		quiet,
		removed,
		renamed,
		renaming,
		retitled,
		retitling,
		shown,
		trimmed,
		versioned,
		worded,
	};
}

export function useIncompleteFailures() {
	// @ts-expect-error `failures` must name SubtitleRejected.
	useAction(api.retitle, { failures: {} });
	// @ts-expect-error The command cannot fail with TitleRejected.
	useAction(api.retitle, { failures: { SubtitleRejected: "message", TitleRejected: "silent" } });
	// @ts-expect-error A new entry's form must say what SubtitleRejected shows.
	useCreate(api.retitle, { initialValues: { id: 1, title: "" } });
	// @ts-expect-error An editor must say what SubtitleRejected shows.
	useEditor(api.retitle, { fixed: { id: 1 }, query });
}

export function useFieldRejections() {
	const form = { fields: Draft, initialValues: { title: "" } };
	const { name, runtime } = api.create;
	const named = useCreate({ name, run: () => Effect.fail(new NameRejected({ field: "title", message: "Taken" })), runtime }, form);
	expectTypeOf(named.failure).toEqualTypeOf<Option.Option<NameRejected>>();
	// @ts-expect-error The form has no field "subtitle" that could show StaleRejected.
	useCreate({ name, run: () => Effect.fail(new StaleRejected({ field: "subtitle", message: "Old" })), runtime }, form);
}

export function useIncompleteForms() {
	// @ts-expect-error The payload's id and version come from neither the form nor `fixed`.
	useCreate(api.update, { initialValues: { title: "" } });
	// @ts-expect-error A field needs its initial value.
	useCreate(api.create, { initialValues: {} });
	// @ts-expect-error The form has no field with this name.
	useCreate(api.create, { initialValues: { titel: "" } });
	// @ts-expect-error `input` must give the whole payload.
	useCreate(api.update, { fields: Draft, initialValues: { title: "" }, input: ({ title }) => ({ id: 1, title }) });
	// @ts-expect-error A form keeps what somebody typed under the operation's name.
	useCreate({ run: api.create.run, runtime: api.create.runtime }, { fields: Draft, initialValues: { title: "" } });
	// @ts-expect-error A fixed value has the payload's type.
	useEditor(api.update, { fixed: { id: "1" }, query });
	// @ts-expect-error `fixed` must give the version, which the row does not have.
	useEditor(api.rename, { fixed: { id: 1 }, query });
	// @ts-expect-error Without `fixed` nothing gives the version.
	useEditor(api.rename, { query });
	// @ts-expect-error The form shows either a row or a query's answer.
	useEditor(api.rename, { fixed: { expectedVersion: 1, id: 1 }, query, row });
	// @ts-expect-error A row needs `fixed`, also when the form's fields give the whole payload.
	useEditor(api.update, { row });
	// @ts-expect-error A form has to start from something.
	useEditor(api.update, { fixed: { id: 1 } });
}

export function unhandledQueryView(shown: QueryState<string, SubtitleRejected>) {
	// @ts-expect-error A view must say what SubtitleRejected shows.
	return createElement(QueryView<string, SubtitleRejected>, { content: (title) => title, query: shown });
}
