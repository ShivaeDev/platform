import { useState } from "react";
import type { BoundOperation } from "@shivaedev/client/boundOperation.ts";
import type { FailuresOption } from "@shivaedev/client/failureChoices.ts";
import { untilReflected } from "@shivaedev/contract/commandSignal.ts";
import { type ActionState, useActionState } from "#client/resultState.ts";
import type { NoticeDescriptor } from "#noticeTypes.ts";

export type PendingCommandOptions<TInput, TValue, E = never, R = never, TSilent extends boolean = false> = {
	readonly value: TValue;
	readonly wanted: (input: TInput) => TValue;
} & FailuresOption<E, TInput, NoticeDescriptor<R>, TSilent>;
export interface PendingCommandState<TInput, A, E, TValue> extends ActionState<TInput, A, E> {
	readonly value: TValue;
}

export function usePendingCommand<TInput, A, E, R, TRuntimeError, TValue, TSilent extends boolean = false>(
	command: BoundOperation<TInput, A, E, R, TRuntimeError>,
	options: PendingCommandOptions<NoInfer<TInput>, TValue, E, R, TSilent>,
): PendingCommandState<TInput, A, E | TRuntimeError, TValue> {
	const { run, runtime } = command;
	const { failures, silent, value, wanted } = options;
	// The reply arrives before the live queries the command changed are updated, so the action ends when the command is reflected.
	const action = useActionState({ run: (input: TInput) => untilReflected(run(input)), runtime }, { failures, silent });
	const [held, hold] = useState(value);
	return {
		...action,
		dispatch: (input) => {
			hold(() => wanted(input));
			action.dispatch(input);
		},
		value: action.pending ? held : value,
	};
}
