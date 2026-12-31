import type { Cause, Effect } from "effect";
import { Command, Component } from "effect/ui";
import type { CheckedCommand } from "@shivaedev/contract/Bound.ts";
import { chosenFailure } from "#chosenFailure.ts";
import type { FailuresOption, FieldRejected } from "#failureChoices.ts";
import type { MayRun, NeedsOfRun, SignInFor } from "#ui/needs.ts";
import { SendCommand } from "#ui/SendCommand.ts";
import type { Notice, SendServices } from "#ui/Sending.ts";
import { keepWay } from "#ui/sendWays.ts";

interface Sendable<TInput, A, E, R> {
	readonly name: string;
	readonly run: (input: TInput) => Effect.Effect<A, E, R>;
}

interface Answers<TInput, A, E, M1, M2> {
	readonly onFailure?: (cause: Cause.Cause<E>) => M2;
	readonly onSuccess?: (value: A) => M1;
	readonly says?: (value: A, input: TInput) => Notice | undefined;
}

type Options<TInput, A, E, M1, M2, TSilent extends boolean> = Answers<TInput, A, E, M1, M2> &
	FailuresOption<E, TInput, Pick<Notice, "message">, TSilent, FieldRejected>;

type Given<T> = Partial<T> extends T ? [options?: T] : [options: T];

// A contract's command for a component to run: `$.run(remove({ id }))`. The corner of the page tells what `says` returns and every failure
// that the component does not keep to itself.
export function sends<
	TInput,
	A,
	E,
	M1 = Component.Noop,
	M2 = Component.Noop,
	TSilent extends boolean = false,
	TChecks = never,
	R extends MayRun = never,
>(
	command: CheckedCommand<TChecks> & Sendable<TInput, A, E, R>,
	...[options]: Given<Options<TInput, A, E, M1, M2, TSilent>>
): (input: TInput) => Command.Command<M1 | M2, SendCommand | NeedsOfRun<R> | SignInFor<TChecks>>;
export function sends<TInput, A, E, M1, M2>(
	command: Sendable<TInput, A, E, SendServices>,
	{ onFailure, onSuccess, says, ...choices }: Answers<TInput, A, E, M1, M2> = {},
) {
	const way = keepWay(() => ({
		chooses: (error, input: TInput, gone) => chosenFailure(error, input, gone ? { ...choices, silent: false } : choices),
		retries: onFailure === undefined,
		run: (input: TInput) => command.run(input),
		says: says && ((value: A, input: TInput) => says(value, input)),
	}));
	return (input: TInput) =>
		SendCommand.make({ command: command.name, input, way }).pipe(
			Command.match({
				onFailure: (cause: Cause.Cause<E>) => onFailure?.(cause) ?? Component.noop,
				onSuccess: (value: A) => onSuccess?.(value) ?? Component.noop,
			}),
		);
}
