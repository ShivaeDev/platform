import { Cause, Option, Predicate } from "effect";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { wordsOf } from "@shivaedev/kit/pressing/wordsOf.ts";
import type { Sending } from "#ui/Sending.ts";
import { canTryAgain, commandFailure, type UnexpectedFailure } from "#unexpectedFailure.ts";

export type UnexpectedWords = (failure: UnexpectedFailure) => string;

export interface ToldFailure {
	readonly id: string;
	readonly kind: "outdated" | "refused" | "unsent";
	readonly message: string;
	readonly unreachable: boolean;
}

// What a notice says of a command that failed. Nothing where the code that sent it keeps the failure to itself.
export function toldFailure(cause: Cause.Cause<unknown>, sending: Sending, gone: boolean, words: UnexpectedWords): ToldFailure | undefined {
	const { chooses, command, input, retries } = sending;
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	function refused(said: string): ToldFailure {
		return { id: `${command}: ${said}`, kind: "refused", message: said, unreachable: false };
	}
	const chosen = chooses(error, input, gone);
	if (chosen?._tag === "message") {
		return refused(chosen.message);
	}
	if (chosen !== undefined) {
		return chosen._tag === "outcome" && Predicate.isObject(chosen.outcome) ? refused(wordsOf(chosen.outcome)) : undefined;
	}
	const kind = failureKind(error);
	const why = kind === "framework" ? "" : wordsOf(error);
	if (why !== "") {
		return refused(why);
	}
	const failure = commandFailure(cause);
	const message = words(failure);
	const unreachable = failure.kind === "connection";
	if ((retries || gone) && canTryAgain(failure)) {
		return { id: `unsent: ${message}`, kind: "unsent", message, unreachable };
	}
	return { ...refused(message), kind: failure.kind === "outdated" ? "outdated" : "refused", unreachable };
}
