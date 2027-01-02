import { type Cause, Schema } from "effect";
import { Command } from "effect/ui";
import { inboxOf } from "#adapters/inbox.ts";
import { chosenFailure } from "#chosenFailure.ts";
import { Asks } from "#ui/Asks.ts";
import { failureWords } from "#ui/failureWords.ts";
import { leadsOn } from "#ui/leadsOn.ts";
import type { MayRun, NeedsOfRun, SignInToSend } from "#ui/needs.ts";
import { own } from "#ui/own.ts";
import { failuresOf, type Rejections } from "#ui/rejections.ts";
import { idOf, runOf, type Sendable } from "#ui/Sendable.ts";
import { SendCommand } from "#ui/SendCommand.ts";
import type { Heard, SendWay } from "#ui/Sending.ts";
import { noticeOf, type Says } from "#ui/says.ts";
import { keepWay } from "#ui/sendWays.ts";
import { WaitBeforeRead } from "#ui/WaitBeforeRead.ts";
import { WaitBeforeShown } from "#ui/WaitBeforeShown.ts";

const isLeaving = Schema.is(Asks.cases.PageLeft);

interface Options<TInput, A, E, TSilent = true> {
	// What it answers or sets, such as the id of a row, where the next answer about the same takes the place of this one. Then the second try of one that
	// could not be sent goes as soon as somebody answers anew. A box or a choice needs none.
	readonly about?: string;
	readonly rejections?: Rejections<E, TInput>;
	readonly says?: Says<A>;
	readonly silent?: TSilent;
}

type Given<TInput, TOptions> = [undefined] extends [TInput] ? [input?: TInput, options?: TOptions] : [input: TInput, options?: TOptions];
type Last<A> = A extends { readonly sends: Leads<infer TValue, unknown, unknown> } ? TValue : A;
type ErrorOfLast<A> = A extends { readonly sends: Leads<unknown, infer E, unknown> } ? E : never;
type NeedsOfLast<A> = A extends { readonly sends: Leads<unknown, unknown, infer R> } ? R : never;

type OnlyKnown<TKey extends string> = {
	readonly [K in TKey]: K extends keyof Options<never, never, never>
		? unknown
		: K extends "onDone" | "onSuccess"
			? "write `onDone` beside `runs`: the control gets the answer"
			: `send has no ${K}`;
};
type Checked<TInput, TQuery> = [TQuery] extends [never] ? TInput : "this is a query: name it in `queries`";

interface Pressed<A, T> {
	readonly asks: boolean;
	readonly by: object;
	readonly of?: NonNullable<SendWay["control"]>["of"];
	readonly onDone: (value: A) => unknown;
	readonly onFailure: (words: string, elsewhere: boolean, read?: Command.Command<void, WaitBeforeRead>) => T;
	readonly onSuccess: (value: A, heard: boolean, shown: Command.Command<void, WaitBeforeShown>) => T;
}

interface Leads<out A, out E, out R> {
	readonly "~leads"?: { readonly error: E; readonly needs: R; readonly value: A };
	readonly command: string;
	readonly input: unknown;
	readonly way: object;
}

export interface Sent<A, E, TNeeds = never> extends Command.Unmatched<A, Cause.Cause<E>, SendCommand | TNeeds, "Effect"> {
	readonly asked: <T>(pressed: Pressed<A, T>) => Command.Command<T, SendCommand | TNeeds>;
	readonly sends: Leads<A, E, TNeeds>;
}

interface AnyOptions<A> {
	readonly about?: string;
	readonly rejections?: object;
	readonly says?: Says<A>;
	readonly silent?: boolean;
}

// A command with its input: a contract's, or a function of your own that returns an Effect. Where that asks for something first, such as a photo,
// it may return another `send(…)` made of it: that one is sent, and Try again sends it again without asking. A failure shows below the control that was pressed,
// and in the corner of the page where Try again helps, the control has gone or nobody pressed one.
export function send<
	TInput,
	A,
	E,
	TKey extends string = never,
	TChecks = never,
	TQuery = never,
	const TSilent extends boolean = false,
	R extends MayRun = never,
>(
	command: Sendable<TInput, A, E, TChecks, TQuery, R>,
	...given: Given<Checked<NoInfer<TInput>, TQuery>, OnlyKnown<TKey> & Options<NoInfer<TInput>, Last<A>, E, TSilent>>
): Sent<Last<A>, E | ErrorOfLast<A>, NeedsOfLast<A> | NeedsOfRun<R> | SignInToSend<TChecks, E>> &
	(TSilent extends true ? { readonly silent: true } : unknown);
export function send<TInput, A, E>(command: Sendable<TInput, A, E, unknown>, input: TInput, options: AnyOptions<A> = {}): Sent<A, E> {
	const { about, rejections, says, silent } = options;
	const choices = { failures: failuresOf(rejections), silent };
	const id = idOf(command);
	function sends(pressed: Pick<SendWay<TInput, A>, "about" | "control" | "succeeds">) {
		const way = keepWay(() => {
			const mine: SendWay<TInput, A> = {
				...pressed,
				chooses: (error, given) => chosenFailure(error, given, choices),
				retries: true,
				run: runOf(command),
				says: says === undefined ? undefined : (value) => noticeOf(says, value),
			};
			return typeof command === "function" ? leadsOn(mine) : mine;
		});
		return { command: id, input, way };
	}
	const unpressed = sends({ about });
	const sent: Command.Unmatched<A, Cause.Cause<E>, SendCommand, "Effect"> = SendCommand.make(unpressed);
	return Object.assign(sent, {
		asked: <T>({ asks, by, of, onDone, onFailure, onSuccess }: Pressed<A, T>) => {
			const part = inboxOf(by);
			let failure: Heard | undefined;
			function hears(heard: Heard) {
				failure = heard;
			}
			function succeeds(value: A) {
				const message = own(() => onDone(value));
				if (message === undefined || part === undefined || part.tells(message) || part.at === undefined || !isLeaving(message)) {
					return;
				}
				return { from: part.at, href: message.href, instead: message.instead };
			}
			return SendCommand.make(sends({ about: about ?? of, control: { asks, hears, of }, succeeds: part && succeeds })).pipe(
				Command.match({
					onFailure: (cause: Cause.Cause<E>) =>
						failure === undefined
							? onFailure(failureWords(cause), true)
							: onFailure(failure.words, failure.elsewhere, failure.elsewhere ? undefined : WaitBeforeRead.make({ unread: failure.unread })),
					onSuccess: (value: A) => onSuccess(value, part !== undefined, WaitBeforeShown.make({ command: id, input })),
				}),
			);
		},
		sends: unpressed,
	});
}
