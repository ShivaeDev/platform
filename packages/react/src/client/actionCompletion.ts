import { RegistryContext } from "@effect/atom-react";
import { Cause, Effect, Option } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { useContext, useInsertionEffect, useMemo, useRef } from "react";
import type { BoundOperation } from "#client/boundOperation.ts";
import type { FailureChoices, FailuresOption } from "#client/failures.ts";
import type { NoticeDescriptor, NoticeFeedback } from "#client/notices.ts";
import { useFeedback } from "#client/useFeedback.ts";

export interface ActionOptions<TInput, A, E, R = never> {
	readonly concurrent?: boolean;
	readonly notices?: NoticeFeedback<TInput, A, R>;
	readonly onFailure?: (error: E, input: TInput) => void;
	readonly onSuccess?: (value: A, input: TInput) => void;
}

export type OperationActionOptions<TInput, A, E, R, TSilent extends boolean = false> = ActionOptions<
	NoInfer<TInput>,
	NoInfer<A>,
	NoInfer<E>,
	NoInfer<R>
> &
	FailuresOption<E, TInput, NoticeDescriptor<R>, TSilent>;

type Source<TInput, A, E, R, TRuntimeError> = Atom.AtomResultFn<TInput, A, E> | BoundOperation<TInput, A, E, R, TRuntimeError>;

interface Press<TInput, A, E, R, TRuntimeError> extends Pick<BoundOperation<TInput, A, E, R, TRuntimeError>, "run"> {
	readonly input: TInput;
	readonly options: ActionOptions<TInput, A, E, R> & FailureChoices;
}

interface ActionSource<TInput, A, E> {
	readonly atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>;
	readonly dispatch: (input: TInput) => void;
}

// A press takes the `run` and the options of that moment with it, so both may be written inline and an answer is worded as what was pressed.
// `onSuccess` and `onFailure` act on the screen as it is when the answer comes, so they are the latest ones.
export function useActionSource<TInput, A, E, R, TRuntimeError>(
	source: Source<TInput, A, E, R, TRuntimeError>,
	options: Press<TInput, A, E, R, TRuntimeError>["options"],
): ActionSource<TInput, A, E | TRuntimeError> {
	const owned = "runtime" in source ? source.runtime : source;
	const registry = useContext(RegistryContext);
	const feedback = useFeedback("runtime" in source ? source.runtime : undefined);
	const latestRef = useRef({ options, source });
	const activeRef = useRef(false);
	const concurrent = options.concurrent;
	useInsertionEffect(() => {
		latestRef.current = { options, source };
	}, [options, source]);
	useInsertionEffect(() => {
		activeRef.current = true;
		return () => {
			activeRef.current = false;
		};
	}, []);
	return useMemo((): ActionSource<TInput, A, E | TRuntimeError> => {
		if (!("fn" in owned)) {
			return { atom: owned, dispatch: (input) => registry.set(owned, input) };
		}
		function rejected(cause: Cause.Cause<E>, { input, options: pressed }: Press<TInput, A, E, R, TRuntimeError>) {
			return Effect.suspend(() => {
				const error = Cause.findErrorOption(cause);
				if (activeRef.current && Option.isSome(error)) {
					latestRef.current.options.onFailure?.(error.value, input);
				}
				feedback.failed(cause, input, pressed);
				return Effect.failCause(cause);
			});
		}
		function completed(value: A, { input, options: pressed }: Press<TInput, A, E, R, TRuntimeError>) {
			return Effect.sync(() => {
				if (activeRef.current) {
					latestRef.current.options.onSuccess?.(value, input);
				}
				feedback.succeeded(pressed.notices?.onSuccess?.(value, input));
				return value;
			});
		}
		function execute(press: Press<TInput, A, E, R, TRuntimeError>) {
			return Effect.suspend(() => press.run(press.input)).pipe(
				Effect.withSpan("ui.action", { root: true }),
				Effect.matchCauseEffect({ onFailure: (cause) => rejected(cause, press), onSuccess: (value) => completed(value, press) }),
			);
		}
		const atom = owned.fn(execute, { concurrent });
		return {
			atom,
			dispatch: (input) => {
				const latest = latestRef.current;
				if ("run" in latest.source) {
					registry.set(atom, { input, options: latest.options, run: latest.source.run });
				}
			},
		};
	}, [owned, registry, concurrent, feedback]);
}
