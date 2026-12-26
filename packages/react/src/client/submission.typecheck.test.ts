import { Context, Effect, Layer, type Option, Schema, SchemaGetter } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { expectTypeOf } from "vitest";
import { useCreate } from "#client/create.ts";
import { useEditor } from "#client/editor.ts";
import { type SubmissionConfig, submission } from "#client/submission.ts";

class Decode extends Context.Service<Decode, { readonly prefix: string }>()("@shivaedev/react/test/Decode") {}
const Draft = Schema.Struct({
	count: Schema.NumberFromString,
	title: Schema.String.pipe(
		Schema.decodeTo(Schema.String, {
			decode: SchemaGetter.transformEffect((title) => Effect.map(Decode, ({ prefix }) => prefix + title)),
			encode: SchemaGetter.passthrough(),
		}),
	),
});
const initialValues = { count: "1", title: "" };
const query = Atom.make(AsyncResult.success(initialValues));
const emptyRuntime = Atom.runtime(Layer.empty);
const runtime = Atom.runtime(Layer.succeed(Decode)({ prefix: "" }));
type Values = typeof Draft.Type;
function create(values: Values) {
	expectTypeOf(values.count).toEqualTypeOf<number>();
	return Effect.succeed(values.title);
}
function save(values: Values) {
	return Effect.succeed({ ...initialValues, title: values.title });
}

export function useFormOptionsExamples() {
	const config = { fields: Draft, initialValues };
	const created = useCreate({ name: "create", run: create, runtime }, config);
	const editor = useEditor({ name: "save", run: save, runtime }, { fields: Draft, query, values: (row) => row });
	const submitted = submission({ ...config, runtime, save: (values) => Effect.succeed(values.title) });
	expectTypeOf(created.created).toEqualTypeOf<Option.Option<string>>();
	expectTypeOf(editor.query.data).toEqualTypeOf<Option.Option<typeof initialValues>>();
	return { created, editor, submitted };
}

expectTypeOf<{ runtime: typeof emptyRuntime }>().not.toExtend<Pick<SubmissionConfig<typeof Draft.fields, string, never, never, never>, "runtime">>();
