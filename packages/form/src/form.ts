import { Effect, Layer, Result, type Schema, type SchemaIssue } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRef from "effect/reactivity/AtomRef";
import { persistence } from "#adapters/persistence.ts";
import { draft } from "#draft.ts";
import { refAt } from "#fieldPath.ts";
import { messageAt, schemaFeedback } from "#messages.ts";
import { pathMessageAt } from "#paths.ts";
import { fromRef, propertyRef } from "#refs.ts";
import { type Config, type Decoded, type Encoded, FieldFailure, type Fields, type Form, type Name, type Services, type Submitter } from "#shape.ts";
import { statusOf } from "#statusOf.ts";
import { trackRejections } from "#trackRejections.ts";
import { validation } from "#validation.ts";

const emptyRuntime = Atom.runtime(Layer.empty);

function configuredRuntime<TFields extends Fields, A, E, R, TRuntimeError>(
	config: Config<TFields, A, E, R, TRuntimeError>,
): Atom.AtomRuntime<Services<TFields, R>, TRuntimeError>;
function configuredRuntime(config: { readonly runtime?: Atom.AtomRuntime<never, unknown> }): Atom.AtomRuntime<never, unknown> {
	return config.runtime ?? emptyRuntime;
}

export function form<TFields extends Fields, TValue, TError, TServices = never, TRuntimeError = never>(
	schema: Schema.Struct<TFields>,
	config: Config<TFields, TValue, TError, TServices, TRuntimeError>,
): Form<TFields, TValue, TError, TRuntimeError> {
	const { initialValues, onSubmit } = config;
	const runtime = configuredRuntime(config);
	const { decode, snapshot } = validation(schema);

	const { key, session } = config.persistedDraft ?? {};
	// Without a session nobody owns the text, so a form of a signed-out page stores nothing.
	const stored = key === undefined || session === undefined ? undefined : persistence(schema, key, session, initialValues);
	const editing = draft(initialValues, stored);
	const { values } = editing;
	const status = statusOf();
	const noted = trackRejections(values, status);
	const held: { [TKey in Name<TFields>]?: AtomRef.AtomRef<Encoded<TFields>[TKey]> } = {};
	function refFor<TKey extends Name<TFields>>(name: TKey): AtomRef.AtomRef<Encoded<TFields>[TKey]> {
		const known = Object.hasOwn(held, name) ? held[name] : undefined;
		if (known !== undefined) {
			return known;
		}
		const made = propertyRef(values, name);
		held[name] = made;
		return made;
	}

	const fromValues = fromRef(values);
	const valuesAtom = Atom.readable((get) => {
		get(editing.mounted);
		return get(fromValues);
	});

	const decoded = runtime.atom((get) =>
		decode(get(valuesAtom)).pipe(
			Effect.match({
				onFailure: (issue): Result.Result<Decoded<TFields>, SchemaIssue.Issue> => Result.fail(issue),
				onSuccess: (value): Result.Result<Decoded<TFields>, SchemaIssue.Issue> => Result.succeed(value),
			}),
		),
	);

	const schemaErrors = schemaFeedback(decoded);

	const error = Atom.family((name: Name<TFields>) =>
		Atom.readable((get): string | undefined => {
			if (get(status.touched)[name] !== true && !get(status.submitted)) {
				return undefined;
			}
			return messageAt(get(status.failures), name) ?? get(schemaErrors.field(name));
		}),
	);

	const submitter: Submitter<Name<TFields>> = {
		fail: (path, message) => Effect.fail(new FieldFailure(typeof path === "string" ? { message, path } : { message, path: path[0], segments: path })),
	};

	const validate = runtime.fn<void>()((_, get) => {
		get.mount(editing.mounted);
		status.attempt();
		return snapshot(values.value);
	});

	const submit = runtime.fn<void>()((_, get) => {
		get.mount(editing.mounted);
		return Effect.gen(function* () {
			status.attempt();
			const submission = editing.submission();
			const submitted = submission.values;
			const { decoded: value } = yield* snapshot(submitted);
			return yield* onSubmit(value, submitter, submitted).pipe(
				Effect.tapError(noted(submitted)),
				Effect.tap((saved) => Effect.sync(() => submission.accept(config.savedValues?.(saved)))),
			);
		});
	});

	return {
		blur: status.touch,
		change: (name, value) => {
			refFor(name).set(value);
			status.touch(name);
		},
		changeAt: (path, value) => {
			refAt(values, path).set(value);
			status.touch(path[0]);
		},
		dirty: editing.dirty,
		error,
		errorAt: Atom.family((path: readonly [Name<TFields>, ...PropertyKey[]] | readonly []) => {
			const message = schemaErrors.at(path);
			const name = path[0];
			if (name === undefined) {
				return Atom.readable((get) => (get(status.submitted) ? get(message) : undefined));
			}
			return Atom.readable((get) =>
				get(status.touched)[name] === true || get(status.submitted) ? (pathMessageAt(get(status.paths), path) ?? get(message)) : undefined,
			);
		}),
		field: refFor,
		fieldAt: (path) => refAt(values, path),
		fromBefore: editing.fromBefore,
		origins: editing.origins,
		receive: editing.receive,
		revert: editing.revert,
		schema,
		submit,
		submitting: Atom.map(submit, AsyncResult.isWaiting),
		validate,
		values,
	};
}
