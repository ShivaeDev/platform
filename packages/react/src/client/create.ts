import { Equal, Option, type Schema } from "effect";
import { useCallback, useContext, useState } from "react";
import { DraftSessionContext } from "@shivaedev/form/react.ts";
import type { Decoded, Encoded, FieldFailure, Fields, Form, Services } from "@shivaedev/form/shape.ts";
import { formFields } from "#client/adapters/formFields.ts";
import { typedCreate } from "#client/adapters/operationHooks.ts";
import { useTextUntilLeft } from "#client/adapters/useTextUntilLeft.ts";
import type { LooseOperation, NamedOperation } from "#client/boundOperation.ts";
import { draftKey } from "#client/draftKey.ts";
import type { FailureChoices, FormFailuresOption } from "#client/failures.ts";
import type { DecodingServicesOption, FieldsOption, FormFields, NoFixed, Unfixed } from "#client/operationForm.ts";
import { type InputOption, type LooseInput, operationInput } from "#client/operationInput.ts";
import { type SaveState, useSaveState } from "#client/saveState.ts";
import { submission } from "#client/submission.ts";
import { type Attachments, useKeptAttachments } from "#client/useKeptAttachments.ts";
import { useSubmissionCallbacks } from "#client/useSubmissionCallbacks.ts";
import type { NoticeFeedback } from "#noticeTypes.ts";
export interface CreateOptions<TFields extends Fields, TCreated, R> {
	readonly attachments?: Attachments;
	readonly initialValues: Encoded<TFields>;
	// Her unsaved text stays when she leaves the form, and is there again when she comes back.
	readonly keepText?: boolean;
	readonly notices?: NoticeFeedback<Decoded<TFields>, TCreated, Services<TFields, R>>;
	readonly onSuccess?: ((created: TCreated, values: Decoded<TFields>) => void) | undefined;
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
	operation: NamedOperation<TInput, TCreated, TSaveError, R, TRuntimeError> & { readonly payload?: TPayload },
	options: NoInfer<CreateOptions<FormFields<TPayload, TFixed, TFields>, TCreated, R>> &
		FieldsOption<TPayload, TFields> &
		InputOption<FormFields<TPayload, TFixed, TFields>, TFixed, TInput, NoInfer<R>, Unfixed<TInput, FormFields<TPayload, TFixed, TFields>, TFixed>> &
		NoInfer<DecodingServicesOption<FormFields<TPayload, TFixed, TFields>, R>> &
		FormFailuresOption<FormFields<TPayload, TFixed, TFields>, TSaveError, Services<FormFields<TPayload, TFixed, TFields>, R>, TSilent>,
) => Create<FormFields<TPayload, TFixed, TFields>, TCreated, TSaveError, TRuntimeError>;
export type LooseCreate = (
	operation: LooseOperation,
	options: CreateOptions<Fields, unknown, unknown> & FailureChoices & LooseInput & { readonly fields?: Schema.Struct<Fields> },
) => Create<Fields, unknown, unknown, unknown>;
const useLooseCreate: LooseCreate = (operation, options) => {
	const { fixed, initialValues } = options;
	const { runtime } = operation;
	const [fields] = useState(() => formFields(operation.payload, options.fields, fixed));
	const session = useContext(DraftSessionContext);
	const callbacks = useSubmissionCallbacks(fields, operationInput(operation, options), options, runtime, options.notices);
	const [persistedDraft] = useState(() => ({ key: draftKey(operation, fields.fields, fixed), session }));
	const attachmentsOf = useKeptAttachments(options.attachments, persistedDraft);
	const [entry, hold] = useState(() => {
		const attachments = attachmentsOf(persistedDraft);
		function start() {
			return submission({ ...callbacks, attachments, fields, initialValues, persistedDraft, runtime });
		}
		return { created: Option.none<unknown>(), current: start(), empty: initialValues, start };
	});
	const { created, current } = entry;
	const settled = useCallback(
		(value: unknown) => {
			const next = entry.start();
			next.form.values.set(nextEntry(entry.empty, entry.current.form.values.value, entry.current.sent()?.typed));
			hold({ ...entry, created: Option.some(value), current: next });
		},
		[entry],
	);
	useTextUntilLeft({ about: entry.start, form: current.form, keepText: options.keepText });
	return { ...useSaveState(current, options.onSuccess, settled), created, form: current.form };
};
export const useCreate = typedCreate(useLooseCreate);
