import type { Command } from "effect/ui";

// `confirm` is the word on the button that does it, and without it the words of the button that asks. `destructive` is `false` for what is not
// lost, such as a consent or a price.
export interface Question {
	readonly cancel?: string | undefined;
	readonly confirm?: string | undefined;
	readonly description: string;
	readonly destructive?: boolean | undefined;
	readonly title: string;
}

type Asked<A, R> = <T>(told: { readonly onFailure: (words: string) => T; readonly onSuccess: (value: A) => T }) => Command.Command<T, R>;

// `send(api.notes.remove, { id })` of client, or a Command.Service of your own whose error has a `message`. tsc prints this name where `runs` gets the bare command.
export type SendWithItsInput<A, R> =
	| (Command.Unmatched<A, { readonly message: string }, R, "Effect"> & { readonly asked?: undefined })
	| (Command.Unmatched<A, unknown, R, "Effect"> & { readonly asked: Asked<A, R> })
	| (Command.Issued<A, R, never, "Effect"> & { readonly asked?: undefined });

interface Running<M, A, S> {
	readonly onDone?: M | ((value: A) => M) | undefined;
	readonly runs: S;
}

interface NotRunning {
	readonly onDone?: undefined;
	readonly runs?: never;
}

export type Pressing<M, A, R, S = SendWithItsInput<A, R>> = (NotRunning | Running<M, A, S>) & {
	readonly asks?: Question | false;
	readonly disabled?: boolean | string | undefined;
};

export type Turning<M, A, R> = Pressing<M, A, R, (on: boolean) => SendWithItsInput<A, R>>;

export type Picking<M, V, A, R> =
	| { readonly onDone?: undefined; readonly onPick: (value: V) => M; readonly runs?: never }
	| { readonly onDone?: M | ((value: A) => M) | undefined; readonly onPick?: undefined; readonly runs: (value: V) => SendWithItsInput<A, R> };

export interface AsksFirst {
	readonly asks: Question | false;
}

export interface AnyPressing<M, A, R> {
	readonly asks?: Question | false | undefined;
	readonly disabled?: boolean | string | undefined;
	readonly onDone?: M | ((value: A) => M) | undefined;
	readonly runs?: SendWithItsInput<A, R> | ((on: boolean) => SendWithItsInput<A, R>) | undefined;
}

export function isDisabled({ disabled }: { readonly disabled?: boolean | string | undefined }) {
	return disabled !== undefined && disabled !== false;
}
