import { Option, type Schema } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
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
import { useEditorQuery } from "#client/useEditorQuery.ts";
import type { LoadedQueryState } from "#client/useLoaderQuery.ts";
import { useSubmissionCallbacks } from "#client/useSubmissionCallbacks.ts";
import { useTextFromBefore } from "#client/useTextFromBefore.ts";
import { loadedQuery } from "#loadedQuery.ts";
import type { NoticeFeedback } from "#noticeTypes.ts";
import { type Submission, submission } from "#submission.ts";
export interface EditorOptions<TFields extends Fields, TRow, TQueryError, TSaved, R> {
	// Her unsaved text stays when she leaves the form, and is there again when she comes back.
	readonly keepText?: boolean;
	readonly notices?: NoticeFeedback<Decoded<TFields>, TSaved, Services<TFields, R>>;
	readonly onSuccess?: ((saved: TSaved, values: Decoded<TFields>) => void) | undefined;
	readonly query: Atom.Atom<AsyncResult.AsyncResult<TRow, TQueryError>>;
}
export interface Editor<TFields extends Fields, TRow, TQueryError, TSaveError, TRuntimeError, TSaved = TRow>
	extends SaveState<TSaveError | TRuntimeError> {
	readonly form: Form<TFields, TSaved, TSaveError | FieldFailure, TRuntimeError> | undefined;
	readonly query: QueryState<TRow, TQueryError>;
}
export interface LoadedEditor<TFields extends Fields, TRow, TQueryError, TSaveError, TRuntimeError, TSaved = TRow>
	extends Omit<Editor<TFields, TRow, TQueryError, TSaveError, TRuntimeError, TSaved>, "form" | "query"> {
	readonly form: Form<TFields, TSaved, TSaveError | FieldFailure, TRuntimeError>;
	readonly query: LoadedQueryState<TRow, TQueryError>;
}
type Derived<TFields> = [TFields] extends [never] ? true : false;
interface Held {
	readonly editing: Submission<Fields, unknown, unknown, unknown>;
	readonly query: Atom.Atom<unknown>;
	readonly values: (row: unknown) => Encoded<Fields>;
}
// The command's success must be a row the form can read back, so `values` (or the derived values) reads both the query's row and the saved result.
export type UseEditor = <
	TInput,
	TSaved,
	TSaveError,
	R,
	TRuntimeError,
	TRow,
	TQueryError,
	TPayload = never,
	TFixed extends Partial<TInput> = NoFixed,
	TFields extends Fields = never,
	TLoaded extends NoInfer<TRow> | undefined = undefined,
	TSilent extends boolean = false,
>(
	operation: NamedOperation<TInput, TSaved, TSaveError, R, TRuntimeError> & { readonly payload?: TPayload },
	options: EditorOptions<NoInfer<FormFields<TPayload, TFixed, TFields>>, TRow, TQueryError, NoInfer<TSaved>, NoInfer<R>> & {
		readonly loaded?: TLoaded;
	} & FieldsOption<TPayload, TFields> &
		InputOption<
			FormFields<TPayload, TFixed, TFields>,
			TFixed,
			TInput,
			NoInfer<R>,
			| Unfixed<TInput, FormFields<TPayload, TFixed, TFields>, TFixed>
			| (Derived<TFields> extends true ? MissingFromRow<TRow | TSaved, FormFields<TPayload, TFixed, TFields>> : never)
		> &
		NoInfer<ValuesOption<TRow | TSaved, FormFields<TPayload, TFixed, TFields>, Derived<TFields>>> &
		NoInfer<DecodingServicesOption<FormFields<TPayload, TFixed, TFields>, R>> &
		NoInfer<EditorQueryFailuresOption<TLoaded, TQueryError>> &
		FormFailuresOption<FormFields<TPayload, TFixed, TFields>, TSaveError, Services<FormFields<TPayload, TFixed, TFields>, R>, TSilent>,
) => [TLoaded] extends [undefined]
	? Editor<FormFields<TPayload, TFixed, TFields>, TRow, TQueryError, TSaveError, TRuntimeError, TSaved>
	: LoadedEditor<FormFields<TPayload, TFixed, TFields>, TRow, TQueryError, TSaveError, TRuntimeError, TSaved>;
export type LooseEditor = (
	operation: LooseOperation,
	options: EditorOptions<Fields, unknown, unknown, unknown, unknown> &
		FailureChoices &
		LooseInput & {
			readonly fields?: Schema.Struct<Fields>;
			readonly loaded?: unknown;
			readonly queryFailures?: FailureChoices["failures"];
			readonly values?: (row: unknown) => Encoded<Fields>;
		},
) => Editor<Fields, unknown, unknown, unknown, unknown, unknown> | LoadedEditor<Fields, unknown, unknown, unknown, unknown, unknown>;
const useLooseEditor: LooseEditor = (operation, options) => {
	const { fixed } = options;
	const { runtime } = operation;
	const [fields] = useState(() => formFields(operation.payload, options.fields, fixed));
	const config = { ...options, fields, runtime };
	const session = useContext(DraftSessionContext);
	const callbacks = useSubmissionCallbacks(fields, operationInput(operation, options), config, runtime, config.notices);
	const { query, row } = useEditorQuery(config);
	const [held, hold] = useState<Held | undefined>(undefined);
	let current = held?.query === config.query ? held : undefined;
	if (current === undefined && Option.isSome(row)) {
		// An application's own query has no request to name the record, so there `fixed` has to.
		const about = queryRequest(config.query) ?? fixed;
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
	useTextUntilLeft({ about: config.query, form, keepText: options.keepText });
	const saveState = useSaveState(current?.editing, options.onSuccess);
	if ("loaded" in config && form !== undefined) {
		return { ...saveState, form, query: loadedQuery(query, config.loaded) };
	}
	return { ...saveState, form, query };
};
export const useEditor = typedEditor(useLooseEditor);
