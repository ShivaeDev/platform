import { Cause, Hash, Option, Predicate } from "effect";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { chosenFailure, messageOf } from "#chosenFailure.ts";
import type { Sending } from "#ui/Sending.ts";
import { type UnexpectedFailure, unexpectedFailure } from "#unexpectedFailure.ts";

export type UnexpectedWords = (failure: UnexpectedFailure) => string;

interface ToldFailure {
	readonly id: string;
	readonly message: string;
	readonly unsent: boolean;
}

function canRetry({ kind }: UnexpectedFailure) {
	return kind === "connection" || kind === "unavailable";
}

// What a notice says of a command that failed. Nothing where the code that sent it keeps the failure to itself.
export function toldFailure(cause: Cause.Cause<unknown>, sending: Sending, words: UnexpectedWords): ToldFailure | undefined {
	const { choices, command, input, retries } = sending;
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	function refused(why: string) {
		return { id: `${command}: ${why}`, message: why, unsent: false };
	}
	const chosen = chosenFailure(error, input, choices);
	if (chosen?._tag === "message") {
		return refused(chosen.message);
	}
	if (chosen !== undefined) {
		return chosen._tag === "outcome" && Predicate.isObject(chosen.outcome) ? refused(messageOf(chosen.outcome)) : undefined;
	}
	if (failureKind(error) === "request") {
		return refused(messageOf(error));
	}
	const failure = unexpectedFailure(cause);
	const message = words(failure);
	return retries && canRetry(failure) ? { id: `${command} ${Hash.hash(input)}`, message, unsent: true } : refused(message);
}
