import { Cause, type Effect, Option } from "effect";
import { Command } from "effect/ui";
import type { CheckedCommand } from "@shivaedev/contract/Bound.ts";
import { chosenFailure, messageOf } from "#chosenFailure.ts";
import type { FailuresOption, FieldRejected } from "#failureChoices.ts";
import { failureWords } from "#ui/failureWords.ts";
import type { MayRun, NeedsOfRun, SignInFor } from "#ui/needs.ts";
import { SendCommand } from "#ui/SendCommand.ts";
import type { Notice, SendServices } from "#ui/Sending.ts";
import { keepWay } from "#ui/sendWays.ts";

interface Sendable<TInput, A, E, R = SendServices> {
	readonly name: string;
	readonly run: (input: TInput) => Effect.Effect<A, E, R>;
}

type Options<TInput, A, E> = Omit<FailuresOption<E, TInput, Pick<Notice, "message">, false, FieldRejected>, "silent"> & {
	readonly says?: (value: A, input: TInput) => Notice | undefined;
};
type Given<T> = Partial<T> extends T ? [options?: T] : [options: T];
type With<TInput, T> = [undefined] extends [TInput] ? [input?: TInput, ...given: Given<T>] : [input: TInput, ...given: Given<T>];

interface Answers<A, F, S> {
	readonly onFailure: (words: string) => F;
	readonly onSuccess: (value: A) => S;
}

export type Sent<A, E, TNeeds = never> = Command.Unmatched<A, Cause.Cause<E>, SendCommand | TNeeds, "Effect"> & {
	// For what tells the failure itself, such as a question that stays open. The corner tells it only when that is gone by then.
	readonly asked: <F, S>(answers: Answers<A, F, S>) => Command.Command<F | S, SendCommand | TNeeds>;
};

// A contract's command with its input, for a control that runs it. The corner of the page tells what `says` returns and every failure.
export function send<TInput, A, E, TChecks = never, R extends MayRun = never>(
	command: CheckedCommand<TChecks> & Sendable<TInput, A, E, R>,
	...given: With<TInput, Options<TInput, A, E>>
): Sent<A, E, NeedsOfRun<R> | SignInFor<TChecks>>;
export function send<TInput, A, E>(command: Sendable<TInput, A, E>, input: TInput, options: Partial<Options<TInput, A, E>> = {}) {
	const { says, ...choices } = options;
	function made(asked: boolean): Command.Unmatched<A, Cause.Cause<E>, SendCommand, "Effect"> {
		const way = keepWay(() => ({
			chooses: (error, sent: TInput, gone) => chosenFailure(error, sent, asked && !gone ? { silent: true } : choices),
			retries: !asked,
			run: (sent: TInput) => command.run(sent),
			says: says && ((value: A, sent: TInput) => says(value, sent)),
		}));
		return SendCommand.make({ command: command.name, input, way });
	}
	function wordsOf(cause: Cause.Cause<E>) {
		const chosen = chosenFailure(Option.getOrUndefined(Cause.findErrorOption(cause)), input, choices);
		if (chosen?._tag === "message") {
			return chosen.message;
		}
		return chosen?._tag === "outcome" ? messageOf(chosen.outcome) : failureWords(cause);
	}
	return Object.assign(made(false), {
		asked: <F, S>({ onFailure, onSuccess }: Answers<A, F, S>) =>
			made(true).pipe(Command.match({ onFailure: (cause: Cause.Cause<E>) => onFailure(wordsOf(cause)), onSuccess })),
	});
}
