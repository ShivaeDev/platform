import { Cause, Hash, Option, Predicate } from "effect";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { messageOf } from "#chosenFailure.ts";
import type { Sending } from "#ui/Sending.ts";
import { type UnexpectedFailure, unexpectedFailure } from "#unexpectedFailure.ts";

export type UnexpectedWords = (failure: UnexpectedFailure) => string;

interface ToldFailure {
	readonly id: string;
	readonly message: string;
	readonly outdated: boolean;
	readonly unsent: boolean;
}

function canRetry({ kind }: UnexpectedFailure) {
	return kind === "connection" || kind === "unavailable";
}

// What a notice says of a command that failed. Nothing where the code that sent it keeps the failure to itself.
export function toldFailure(cause: Cause.Cause<unknown>, sending: Sending, gone: boolean, words: UnexpectedWords): ToldFailure | undefined {
	const { chooses, command, input, retries } = sending;
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	function refused(told: string) {
		return { id: `${command}: ${told}`, message: told, outdated: false, unsent: false };
	}
	const chosen = chooses(error, input, gone);
	if (chosen?._tag === "message") {
		return refused(chosen.message);
	}
	if (chosen !== undefined) {
		return chosen._tag === "outcome" && Predicate.isObject(chosen.outcome) ? refused(messageOf(chosen.outcome)) : undefined;
	}
	const kind = failureKind(error);
	const why = kind === "request" || (gone && kind === "app") ? messageOf(error) : "";
	if (why !== "") {
		return refused(why);
	}
	const failure = unexpectedFailure(cause);
	const message = words(failure);
	if ((retries || gone) && canRetry(failure)) {
		return { id: `${command} ${Hash.hash(input)}`, message, outdated: false, unsent: true };
	}
	return { ...refused(message), outdated: failure.kind === "outdated" };
}
