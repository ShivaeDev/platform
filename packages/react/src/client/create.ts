import { Equal, Option, type Schema } from "effect";
import { useCallback, useState } from "react";
import type { PersistedDraftConfig } from "@shivaedev/form/persistence.ts";
import { usePersistedDraft } from "@shivaedev/form/react.ts";
import type { Decoded, Encoded, FieldFailure, Fields, Form, Services } from "@shivaedev/form/shape.ts";
import { formFields } from "#client/adapters/formFields.ts";
import { typedCreate } from "#client/adapters/operationHooks.ts";
import type { BoundOperation, LooseOperation } from "#client/boundOperation.ts";
import type { FailureChoices, FormFailuresOption } from "#client/failures.ts";
import type { NoticeFeedback } from "#client/notices.ts";
import type { DecodingServicesOption, FieldsOption, FixedOption, FormFields, NoFixed, Unfixed } from "#client/operationForm.ts";
import { type SaveState, useSaveState } from "#client/saveState.ts";
import { useSubmissionCallbacks } from "#client/useSubmissionCallbacks.ts";
import { submission } from "#submission.ts";
export interface CreateOptions<TFields extends Fields, TCreated, R> {
	readonly initialValues: Encoded<TFields>;
	readonly notices?: NoticeFeedback<Decoded<TFields>, TCreated, Services<TFields, R>>;
	readonly persistedDraft?: PersistedDraftConfig | undefined;
}
export interface Create<TFields extends Fields, TCreated, TSaveError, TRuntimeError> extends SaveState<TSaveError | TRuntimeError> {
	readonly created: Option.Option<TCreated>;
	readonly form: Form<TFields, TCreated, TSaveError | FieldFailure, TRuntimeError>;
}
// What the person typed while the entry was being created starts the next one.
function nextEntry<TValues extends object>(empty: TValues, current: TValues, submitted: TValues | undefined): TValues {
	const sent = new Map(Object.entries(submitted ?? current));
	return { ...empty, ...Object.fromEntries(Object.entries(current).filter(([name, value]) => !Equal.equals(value, sent.get(name)))) };
}
export type UseCreate = <
	TInput,
	TCreated,
	TSaveError,
	R,
	TRuntimeError,
	TPayload = never,
	TFixed extends Partial<TInput> = NoFixed,
	TFields extends Fields = never,
	TSilent extends boolean = false,
>(
	operation: BoundOperation<TInput, TCreated, TSaveError, R, TRuntimeError> & { readonly payload?: TPayload },
	options: NoInfer<CreateOptions<FormFields<TPayload, TFixed, TFields>, TCreated, R>> &
		FieldsOption<TPayload, TFields> &
		FixedOption<TInput, TFixed, Unfixed<TInput, FormFields<TPayload, TFixed, TFields>, TFixed>> &
		NoInfer<DecodingServicesOption<FormFields<TPayload, TFixed, TFields>, R>> &
		FormFailuresOption<FormFields<TPayload, TFixed, TFields>, TSaveError, Services<FormFields<TPayload, TFixed, TFields>, R>, TSilent>,
) => Create<FormFields<TPayload, TFixed, TFields>, TCreated, TSaveError, TRuntimeError>;
export type LooseCreate = (
	operation: LooseOperation,
	options: CreateOptions<Fields, unknown, unknown> & FailureChoices & { readonly fields?: Schema.Struct<Fields>; readonly fixed?: object },
) => Create<Fields, unknown, unknown, unknown>;
const useLooseCreate: LooseCreate = (operation, options) => {
	const { fixed, initialValues } = options;
	const { runtime } = operation;
	const fields = formFields(operation.payload, options.fields, fixed);
	const persistedDraft = usePersistedDraft(options.persistedDraft);
	const callbacks = useSubmissionCallbacks(
		fields,
		(values: Decoded<Fields>) => operation.run({ ...fixed, ...values }),
		options,
		runtime,
		options.notices,
	);
	const [entry, hold] = useState(() => {
		function start() {
			return submission({ ...options, ...callbacks, fields, initialValues, persistedDraft, runtime });
		}
		return { created: Option.none<unknown>(), current: start(), empty: initialValues, start };
	});
	const { created, current } = entry;
	const settled = useCallback(
		(value: unknown) => {
			const next = entry.start();
			next.form.values.set(nextEntry(entry.empty, entry.current.form.values.value, entry.current.submitted()));
			hold({ ...entry, created: Option.some(value), current: next });
		},
		[entry],
	);
	return { ...useSaveState(current.form, settled), created, form: current.form };
};
export const useCreate = typedCreate(useLooseCreate);
