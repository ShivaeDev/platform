import { Predicate } from "effect";
import { Command } from "effect/ui";
import type { Me } from "#holding/Held.ts";
import { Press } from "#holding/Press.ts";
import { type Outcome, Told } from "#holding/teller.ts";
import { messageOf } from "#pressing/messageOf.ts";
import type { Question, SendWithItsInput } from "#pressing/Pressing.ts";

interface Pressed<M, A, R> {
	readonly asks?: Question | false | undefined;
	readonly by: object;
	readonly of?: Me | undefined;
	readonly onDone?: M | ((value: A) => M) | undefined;
	readonly runs: SendWithItsInput<A, R> | undefined;
	readonly sends?: M | undefined;
	readonly wants?: unknown;
	readonly words: string;
}

function wordsIn(error: unknown) {
	return Predicate.hasProperty(error, "message") && Predicate.isString(error.message) ? error.message : "";
}

// One press, as it was when somebody pressed: what a person says yes to is what they read, also when the page changes below it. `tell` brings
// what came of it back to the control.
export function pressOf<M, A, R>({ asks, by, of, onDone, runs, sends, wants, words }: Pressed<M, A, R>, tell: (outcome: Outcome) => never) {
	function onFailure(failed: string, elsewhere = false) {
		return tell({ _tag: "Failed", elsewhere, words: failed });
	}
	// The page hears of the answer by itself, and only what stands around the control can close.
	let closes: Told | undefined;
	function hears(value: A) {
		const message = messageOf(onDone, value);
		if (!(message instanceof Told)) {
			return message;
		}
		closes = message.alone();
		return message.carried();
	}
	function onSuccess(value: A, heard = false, shown?: Command.Command<void, unknown>) {
		return tell({ _tag: "Answered", sends: heard ? closes : messageOf(onDone, value), shown });
	}
	function matched(command: SendWithItsInput<A, R>): Command.Command<unknown, R> {
		if (command.asked !== undefined) {
			return command.asked({ asks: Boolean(asks), by, of, onDone: hears, onFailure, onSuccess });
		}
		return Command.isUnmatched(command)
			? command.pipe(Command.match({ onFailure: (error: unknown) => onFailure(wordsIn(error)), onSuccess: (value: A) => onSuccess(value) }))
			: Command.map(command, (value: A) => onSuccess(value));
	}
	return new Press<R>({
		asks: asks ? { ...asks, words } : undefined,
		runs: runs && matched(runs),
		sends,
		wants,
	});
}
