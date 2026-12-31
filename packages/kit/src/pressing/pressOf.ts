import { Predicate } from "effect";
import { Command } from "effect/ui";
import { Press } from "#holding/Press.ts";
import type { Outcome } from "#holding/teller.ts";
import { messageOf } from "#pressing/messageOf.ts";
import type { Question, SendWithItsInput } from "#pressing/Pressing.ts";

interface Pressed<M, A, R> {
	readonly asks?: Question | false | undefined;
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
export function pressOf<M, A, R>({ asks, onDone, runs, sends, wants, words }: Pressed<M, A, R>, tell: (outcome: Outcome) => never) {
	function onFailure(failed: string) {
		return tell({ _tag: "Failed", words: failed });
	}
	function onSuccess(value: A) {
		return tell({ _tag: "Answered", sends: messageOf(onDone, value) });
	}
	function matched(command: SendWithItsInput<A, R>): Command.Command<unknown, R> {
		if (asks && command.asked !== undefined) {
			return command.asked({ onFailure, onSuccess });
		}
		return Command.isUnmatched(command)
			? command.pipe(Command.match({ onFailure: (error: unknown) => onFailure(wordsIn(error)), onSuccess }))
			: Command.map(command, onSuccess);
	}
	return new Press<R>({
		asks: asks ? { ...asks, words } : undefined,
		runs: runs && matched(runs),
		sends,
		tells: runs?.asked === undefined,
		wants,
	});
}
