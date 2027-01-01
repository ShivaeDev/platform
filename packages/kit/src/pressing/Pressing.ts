import type { Command } from "effect/ui";

export interface Question {
	readonly cancel?: string | undefined;
	readonly confirm?: string | undefined;
	readonly description: string;
	readonly destructive?: boolean | undefined;
	readonly title: string;
}

// What a control tells `send` of the press. `by` is the `h` it is drawn with: a part of client that draws with it hears `onDone` also when the
// control has gone by then, and then `heard` says that nobody else has to tell it.
export interface PressedBy<A, T> {
	readonly asks: boolean;
	readonly by: object;
	// The box or the choice, whose next value takes the place of this one. `next` is what somebody chose before this one was answered: the control
	// runs it after the answer, and where the control has gone by then, it is up to `send`.
	readonly of?: { readonly next?: Command.Command<unknown, unknown> | undefined } | undefined;
	readonly onDone: (value: A) => unknown;
	readonly onFailure: (words: string, elsewhere: boolean, read?: Command.Command<void, unknown>) => T;
	readonly onSuccess: (value: A, heard: boolean, shown?: Command.Command<void, unknown>) => T;
}

type Asked<A, R> = <T>(told: PressedBy<A, T>) => Command.Command<T, R>;

export type SendWithItsInput<A, R> =
	| (Command.Unmatched<A, { readonly message: string }, R, "Effect"> & { readonly asked?: undefined })
	| (Command.Unmatched<A, unknown, R, "Effect"> & { readonly asked: Asked<A, R>; readonly silent?: undefined })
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
