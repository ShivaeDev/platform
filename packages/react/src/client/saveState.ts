import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { type Cause, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { useCallback, useContext, useEffect } from "react";
import { type Decoded, FieldFailure, type Fields, Invalid } from "@shivaedev/form/shape.ts";
import { NoticeContext } from "#client/NoticeContext.ts";
import type { Submission } from "#client/submission.ts";
import { useFinishedWork } from "#client/useFinishedWork.ts";
import { useKeptFocus } from "#client/useKeptFocus.ts";
import { useRecheckOnUnauthorized } from "#client/useRecheckOnUnauthorized.ts";
import { useWhileShown } from "#client/useWhileShown.ts";

const idle = Atom.make(AsyncResult.initial());
const clean = Atom.make(false);
export interface SaveState<E> {
	readonly cause: Option.Option<Cause.Cause<E | FieldFailure | Invalid>>;
	readonly dirty: boolean;
	readonly failure: Option.Option<E>;
	readonly revert: () => void;
	readonly save: (event?: Pick<Event, "preventDefault">) => void;
	readonly saving: boolean;
}
export function useSaveState<TFields extends Fields, A, E, TRuntimeError>(
	current: Submission<TFields, A, E, TRuntimeError> | undefined,
	onSuccess: ((value: A, values: Decoded<TFields>) => void) | undefined,
	settled?: (result: A) => void,
): SaveState<E | TRuntimeError> {
	const form = current?.form;
	const registry = useContext(RegistryContext);
	const succeeded = useWhileShown(onSuccess);
	const result: AsyncResult.AsyncResult<A, E | TRuntimeError | FieldFailure | Invalid> = useAtomValue(form?.submit ?? idle);
	const dirty = useAtomValue(form?.dirty ?? clean);
	useRecheckOnUnauthorized(result);
	const keepFocus = useKeptFocus(result);
	// It runs after the form has taken the answer, so a screen that closes here leaves no draft of what is saved.
	useEffect(
		() =>
			current
			&& registry.subscribe(current.form.submit, (next) => {
				const sent = current.sent();
				if (AsyncResult.isSuccess(next) && !next.waiting && sent !== undefined) {
					settled?.(next.value);
					succeeded(next.value, sent.values);
				}
			}),
		[current, registry, settled, succeeded],
	);
	const notices = useContext(NoticeContext);
	// A refusal is placed on its field, which nobody sees once the form has left the screen.
	const answered = useCallback(
		(left: typeof result) => {
			const refused = Option.getOrUndefined(AsyncResult.error(left));
			if (refused instanceof FieldFailure) {
				notices?.publish({ message: refused.message }, "rejection");
			}
		},
		[notices],
	);
	useFinishedWork(form?.submit, answered);
	const save = useCallback(
		(event?: Pick<Event, "preventDefault">) => {
			event?.preventDefault();
			if (form === undefined || registry.get(form.submit).waiting) {
				return;
			}
			keepFocus();
			registry.set(form.submit, undefined);
		},
		[form, keepFocus, registry],
	);
	const revert = useCallback(() => form?.revert(), [form]);
	const failure = Option.filter(
		AsyncResult.error(result),
		(error): error is E | TRuntimeError => !(error instanceof FieldFailure || error instanceof Invalid),
	);
	return { cause: AsyncResult.cause(result), dirty, failure, revert, save, saving: result.waiting };
}
