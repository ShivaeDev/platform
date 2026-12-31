import { RegistryContext } from "@effect/atom-react";
import { Cause, Effect, Option } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { useContext, useMemo } from "react";
import type { BoundOperation } from "@shivaedev/client/boundOperation.ts";
import type { FailureChoices, FailuresOption } from "@shivaedev/client/failureChoices.ts";
import { useFeedback } from "#client/useFeedback.ts";
import { useWhileShown } from "#client/useWhileShown.ts";
import type { NoticeDescriptor, NoticeFeedback } from "#noticeTypes.ts";
import { useLatestCallback } from "#useLatestCallback.ts";

export interface ActionOptions<TInput, A, E, R = never> {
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
	readonly answered?: () => void;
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
	const latest = useLatestCallback(() => ({ options, source }));
	const onFailure = useWhileShown(options.onFailure);
	const onSuccess = useWhileShown(options.onSuccess);
	return useMemo((): ActionSource<TInput, A, E | TRuntimeError> => {
		if (!("fn" in owned)) {
			return { atom: owned, dispatch: (input) => registry.set(owned, input) };
		}
		function rejected(cause: Cause.Cause<E>, press: Press<TInput, A, E, R, TRuntimeError>) {
			const { input, options: pressed } = press;
			return Effect.suspend(() => {
				const error = Cause.findErrorOption(cause);
				if (Option.isSome(error)) {
					onFailure(error.value, input);
				}
				feedback.failed(cause, input, pressed, { retry: again(press) });
				return Effect.failCause(cause);
			});
		}
		function completed(value: A, { input, options: pressed }: Press<TInput, A, E, R, TRuntimeError>, solved: Iterable<() => void>) {
			return Effect.sync(() => {
				onSuccess(value, input);
				feedback.succeeded(pressed.notices?.onSuccess?.(value, input), solved);
				return value;
			});
		}
		function execute(press: Press<TInput, A, E, R, TRuntimeError>) {
			const solved = feedback.standing(press.input);
			return Effect.suspend(() => press.run(press.input)).pipe(
				Effect.withSpan("ui.action", { root: true }),
				Effect.matchCauseEffect({ onFailure: (cause) => rejected(cause, press), onSuccess: (value) => completed(value, press, solved) }),
				Effect.ensuring(Effect.sync(() => press.answered?.())),
			);
		}
		// The notice may outlive the screen, so it keeps the action alive until its own press has the answer.
		function again(press: Press<TInput, A, E, R, TRuntimeError>) {
			return Effect.suspend(() => {
				const release = registry.mount(atom);
				return Effect.callback<void>((resume) => {
					registry.set(atom, { ...press, answered: () => resume(Effect.void) });
				}).pipe(Effect.ensuring(Effect.sync(release)));
			});
		}
		const atom = owned.fn(execute, { concurrent: true });
		return {
			atom,
			dispatch: (input) => {
				const pressed = latest();
				if ("run" in pressed.source) {
					registry.set(atom, { input, options: pressed.options, run: pressed.source.run });
				}
			},
		};
	}, [owned, registry, feedback, latest, onFailure, onSuccess]);
}
