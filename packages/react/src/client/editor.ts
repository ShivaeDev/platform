import { Equal, Option, type Schema } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import { useContext, useEffect, useState } from "react";
import { queryRequest } from "@shivaedev/contract/queryRequest.ts";
import { DraftSessionContext } from "@shivaedev/form/react.ts";
import type { Decoded, Encoded, FieldFailure, Fields, Form, Services } from "@shivaedev/form/shape.ts";
import { formFields } from "#client/adapters/formFields.ts";
import { typedEditor } from "#client/adapters/operationHooks.ts";
import { rowValues } from "#client/adapters/rowValues.ts";
import { useTextUntilLeft } from "#client/adapters/useTextUntilLeft.ts";
import type { LooseOperation, NamedOperation } from "#client/boundOperation.ts";
import { draftKey } from "#client/draftKey.ts";
import type { EditorQueryFailuresOption, FailureChoices, FormFailuresOption } from "#client/failures.ts";
import type { DecodingServicesOption, FieldsOption, FormFields, MissingFromRow, NoFixed, Unfixed, ValuesOption } from "#client/operationForm.ts";
import { type InputOption, type LooseInput, operationInput } from "#client/operationInput.ts";
import type { QueryState } from "#client/resultState.ts";
import { type SaveState, useSaveState } from "#client/saveState.ts";
import { type EditorQuery, type RowOf, type SourceOption, useEditorQuery } from "#client/useEditorQuery.ts";
import type { LoadedQueryState } from "#client/useLoaderQuery.ts";
import { useSubmissionCallbacks } from "#client/useSubmissionCallbacks.ts";
import { useTextFromBefore } from "#client/useTextFromBefore.ts";
import { loadedQuery } from "#loadedQuery.ts";
import type { NoticeFeedback } from "#noticeTypes.ts";
import { type Submission, submission } from "#submission.ts";
export interface EditorOptions<TFields extends Fields, TSaved, R> {
	readonly keepText?: boolean;
	readonly notices?: NoticeFeedback<Decoded<TFields>, TSaved, Services<TFields, R>>;
	readonly onSuccess?: ((saved: TSaved, values: Decoded<TFields>) => void) | undefined;
}
export interface RowEditor<TFields extends Fields, TSaveError, TRuntimeError, TSaved> extends SaveState<TSaveError | TRuntimeError> {
	readonly form: Form<TFields, TSaved, TSaveError | FieldFailure, TRuntimeError>;
}
export interface Editor<TFields extends Fields, TRow, TQueryError, TSaveError, TRuntimeError, TSaved = TRow>
	extends SaveState<TSaveError | TRuntimeError> {
	readonly form: Form<TFields, TSaved, TSaveError | FieldFailure, TRuntimeError> | undefined;
	readonly query: QueryState<TRow, TQueryError>;
}
export interface LoadedEditor<TFields extends Fields, TRow, TQueryError, TSaveError, TRuntimeError, TSaved = TRow>
	extends RowEditor<TFields, TSaveError, TRuntimeError, TSaved> {
	readonly query: LoadedQueryState<TRow, TQueryError>;
}
type Derived<TFields> = [TFields] extends [never] ? true : false;
interface Held {
	readonly editing: Submission<Fields, unknown, unknown, unknown>;
	readonly fixed: object | undefined;
	readonly query: Atom.Atom<unknown> | undefined;
	readonly values: (row: unknown) => Encoded<Fields>;
}
// The command's success must be a row the form can read back, so `values` (or the derived values) reads both the row and the saved result.
export type UseEditor = <
	TInput,
	TSaved,
	TSaveError,
	R,
	TRuntimeError,
	TRow = never,
	TQueryError = never,
	TPayload = never,
	TFixed extends Partial<TInput> = NoFixed,
	TFields extends Fields = never,
	TLoaded extends NoInfer<TRow> | undefined = undefined,
	TShown = undefined,
	TSilent extends boolean = false,
>(
	operation: NamedOperation<TInput, TSaved, TSaveError, R, TRuntimeError> & { readonly payload?: TPayload },
	options: EditorOptions<NoInfer<FormFields<TPayload, TFixed, TFields>>, NoInfer<TSaved>, NoInfer<R>> &
		SourceOption<TShown, TLoaded, TRow, TQueryError> &
		FieldsOption<TPayload, TFields> &
		InputOption<
			FormFields<TPayload, TFixed, TFields>,
			TFixed,
			TInput,
			NoInfer<R>,
			| Unfixed<TInput, FormFields<TPayload, TFixed, TFields>, TFixed>
			| (Derived<TFields> extends true ? MissingFromRow<RowOf<TShown, TRow> | TSaved, FormFields<TPayload, TFixed, TFields>> : never)
		> &
		NoInfer<ValuesOption<RowOf<TShown, TRow> | TSaved, FormFields<TPayload, TFixed, TFields>, Derived<TFields>>> &
		NoInfer<DecodingServicesOption<FormFields<TPayload, TFixed, TFields>, R>> &
		NoInfer<EditorQueryFailuresOption<TLoaded, TQueryError>> &
		FormFailuresOption<FormFields<TPayload, TFixed, TFields>, TSaveError, Services<FormFields<TPayload, TFixed, TFields>, R>, TSilent>,
) => [TShown] extends [undefined]
	? [TLoaded] extends [undefined]
		? Editor<FormFields<TPayload, TFixed, TFields>, TRow, TQueryError, TSaveError, TRuntimeError, TSaved>
		: LoadedEditor<FormFields<TPayload, TFixed, TFields>, TRow, TQueryError, TSaveError, TRuntimeError, TSaved>
	: RowEditor<FormFields<TPayload, TFixed, TFields>, TSaveError, TRuntimeError, TSaved>;
export type LooseEditor = (
	operation: LooseOperation,
	options: EditorOptions<Fields, unknown, unknown> &
		FailureChoices &
		LooseInput & {
			readonly fields?: Schema.Struct<Fields>;
			readonly loaded?: unknown;
			readonly query?: EditorQuery<unknown, unknown> | undefined;
			readonly queryFailures?: FailureChoices["failures"];
			readonly row?: unknown;
			readonly values?: (row: unknown) => Encoded<Fields>;
		},
) => Editor<Fields, unknown, unknown, unknown, unknown, unknown> | RowEditor<Fields, unknown, unknown, unknown>;
const useLooseEditor: LooseEditor = (operation, options) => {
	const { fixed } = options;
	const { runtime } = operation;
	const [fields] = useState(() => formFields(operation.payload, options.fields, fixed));
	const config = { ...options, fields, runtime };
	const session = useContext(DraftSessionContext);
	const callbacks = useSubmissionCallbacks(fields, operationInput(operation, options), config, runtime, config.notices);
	const { query, row } = useEditorQuery(config);
	const [held, hold] = useState<Held | undefined>(undefined);
	let current = held?.query === config.query && Equal.equals(held?.fixed, fixed) ? held : undefined;
	if (current === undefined && Option.isSome(row)) {
		// A query can answer with a whole list, and an application's own query has no request, so `fixed` names the record as well.
		const request = config.query && queryRequest(config.query);
		const about = request || fixed ? { fixed, request } : undefined;
		const values = config.values ?? rowValues(fields);
		current = {
			editing: submission({
				...callbacks,
				fields,
				initialValues: values(row.value),
				persistedDraft: about === undefined ? undefined : { key: draftKey(operation, fields.fields, about), session },
				runtime,
				savedValues: values,
			}),
			fixed,
			query: config.query,
			values,
		};
		hold(current);
	}
	const form = current?.editing.form;
	const values = current?.values;
	const received = Option.getOrUndefined(row);
	useEffect(() => {
		if (form && values && received !== undefined) {
			form.receive(values(received));
		}
	}, [form, values, received]);
	useTextFromBefore(form);
	useTextUntilLeft({ about: form, form, keepText: options.keepText });
	const saveState = useSaveState(current?.editing, options.onSuccess);
	if (config.query === undefined && form !== undefined) {
		return { ...saveState, form };
	}
	if ("loaded" in config && form !== undefined) {
		return { ...saveState, form, query: loadedQuery(query, config.loaded) };
	}
	return { ...saveState, form, query };
};
export const useEditor = typedEditor(useLooseEditor);
