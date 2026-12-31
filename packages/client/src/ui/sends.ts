import { type Cause, Effect } from "effect";
import { Command, Component } from "effect/ui";
import { chosenFailure } from "#chosenFailure.ts";
import type { FailuresOption } from "#failureChoices.ts";
import { Send } from "#ui/Send.ts";
import type { Notice, SendServices } from "#ui/Sending.ts";

interface Sendable<TInput, A, E> {
	readonly name: string;
	readonly run: (input: TInput) => Effect.Effect<A, E, SendServices>;
}

interface Answers<TInput, A, E, M1, M2> {
	readonly onFailure?: (cause: Cause.Cause<E>) => M2;
	readonly onSuccess?: (value: A) => M1;
	readonly says?: (value: A, input: TInput) => Notice | undefined;
}

type Options<TInput, A, E, M1, M2, TSilent extends boolean> = Answers<TInput, A, E, M1, M2> &
	FailuresOption<E, TInput, Pick<Notice, "message">, TSilent>;

type Given<T> = Partial<T> extends T ? [options?: T] : [options: T];

// A contract's command for a component to run: `$.run(remove({ id }))`. The corner of the page tells what `says` returns and every failure
// that the component does not keep to itself.
export function sends<TInput, A, E, M1 = Component.Noop, M2 = Component.Noop, TSilent extends boolean = false>(
	command: Sendable<TInput, A, E>,
	...[options]: Given<Options<TInput, A, E, M1, M2, TSilent>>
) {
	const { onFailure, onSuccess, says, ...choices }: Answers<TInput, A, E, M1, M2> = options ?? {};
	return (input: TInput) => {
		const sending = {
			chooses: (error: unknown, gone: boolean) => chosenFailure(error, input, gone ? { ...choices, silent: false } : choices),
			command: command.name,
			input,
			retries: onFailure === undefined,
			run: Effect.suspend(() => command.run(input)),
			says: says && ((value: A) => says(value, input)),
		};
		return Send.make({ command: command.name, input, sending }).pipe(
			Command.match({
				onFailure: (cause: Cause.Cause<E>) => onFailure?.(cause) ?? Component.noop,
				onSuccess: (value: A) => onSuccess?.(value) ?? Component.noop,
			}),
		);
	};
}
