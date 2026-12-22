import { useAtomMount, useAtomSet, useAtomValue } from "@effect/atom-react";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import { createContext, useCallback, useContext, useMemo } from "react";
import type { DraftSession } from "#adapters/draftSession.ts";
import type { PersistedDraftConfig } from "#persistence.ts";
import { type InputValue, inputBinding } from "#redactedInput.ts";
import type { Encoded, FieldFailure, Fields, Form, Invalid, Name } from "#shape.ts";
import { useRefValue } from "#useRefValue.ts";
export const DraftSessionContext = createContext<DraftSession | undefined>(undefined);
export function usePersistedDraft(config: PersistedDraftConfig): PersistedDraftConfig;
export function usePersistedDraft(config: PersistedDraftConfig | undefined): PersistedDraftConfig | undefined;
export function usePersistedDraft(config: PersistedDraftConfig | undefined): PersistedDraftConfig | undefined {
	const session = useContext(DraftSessionContext);
	return config ? { ...config, session: session ?? config.session } : undefined;
}
export interface Field<TFields extends Fields, TKey extends Name<TFields>> {
	readonly error: string | undefined;
	readonly name: TKey;
	readonly onBlur: () => void;
	readonly onChange: (value: InputValue<Encoded<TFields>[TKey]>) => void;
	readonly value: InputValue<Encoded<TFields>[TKey]>;
}
export function useField<TFields extends Fields, A, E, TRuntimeError, TKey extends Name<TFields>>(
	form: Form<TFields, A, E, TRuntimeError>,
	name: TKey,
): Field<TFields, TKey> {
	useAtomMount(form.dirty);
	const binding = useMemo(() => inputBinding<Encoded<TFields>[TKey]>(form.schema, [name]), [form, name]);
	const value = binding.toInput(useRefValue(form.field(name)));
	const error = useAtomValue(form.error(name));
	const onChange = useCallback((next: InputValue<Encoded<TFields>[TKey]>) => form.change(name, binding.fromInput(next)), [form, name, binding]);
	const onBlur = useCallback(() => form.blur(name), [form, name]);
	return { error, name, onBlur, onChange, value };
}
export interface Submit<A, E> {
	readonly result: AsyncResult.AsyncResult<A, E>;
	readonly run: () => void;
	readonly submitting: boolean;
}
export function useSubmit<TFields extends Fields, A, E, TRuntimeError>(
	form: Form<TFields, A, E, TRuntimeError>,
): Submit<A, E | TRuntimeError | FieldFailure | Invalid> {
	useAtomMount(form.dirty);
	const result = useAtomValue(form.submit);
	const set = useAtomSet(form.submit);
	const run = useCallback(() => set(), [set]);
	return { result, run, submitting: result.waiting };
}
export function useDirty<TFields extends Fields, A, E, TRuntimeError>(form: Form<TFields, A, E, TRuntimeError>): boolean {
	return useAtomValue(form.dirty);
}
