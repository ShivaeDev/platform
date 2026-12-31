import { Cause, Option, Predicate } from "effect";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { isForbidden, isNotFound, isTransientFailure } from "@shivaedev/errors/taxonomy.ts";
import { chosenFailure, messageOf } from "#chosenFailure.ts";
import type { FailureChoices } from "#failureChoices.ts";
import type { UnexpectedWords } from "#ui/toldFailure.ts";
import { unexpectedFailure } from "#unexpectedFailure.ts";

export interface ReadFailure {
	readonly message: string;
	readonly retries: boolean;
}

function errorIn(cause: Cause.Cause<unknown>) {
	return Option.getOrUndefined(Cause.findErrorOption(cause));
}

// Reading again brings the same answer where the server refused with a rejection of the app's own, unless its class calls it transient.
function canRetry(error: unknown) {
	return !isNotFound(error) && (failureKind(error) !== "app" || isTransientFailure(error));
}

function wordsOf(cause: Cause.Cause<unknown>, choices: FailureChoices, words: UnexpectedWords) {
	const error = errorIn(cause);
	const chosen = chosenFailure(error, undefined, choices);
	if (chosen !== undefined && chosen._tag !== "silent") {
		return chosen._tag === "message" ? chosen.message : messageOf(chosen.outcome);
	}
	return failureKind(error) === "framework" ? words(unexpectedFailure(cause)) : messageOf(error);
}

export function readFailure(cause: Cause.Cause<unknown>, choices: FailureChoices, words: UnexpectedWords): ReadFailure {
	return { message: wordsOf(cause, choices, words), retries: canRetry(errorIn(cause)) };
}

export function isDenied(cause: Cause.Cause<unknown>): boolean {
	const error = errorIn(cause);
	return isForbidden(error) || Predicate.isTagged(error, "QueryReadDenied");
}

export function isMissing(cause: Cause.Cause<unknown>): boolean {
	return isDenied(cause) || isNotFound(errorIn(cause));
}

// While the connection is lost the query waits for the socket, and the app says that it is reconnecting.
export function isWaitingForConnection(cause: Cause.Cause<unknown>): boolean {
	return Cause.hasInterruptsOnly(cause) || Predicate.isTagged(errorIn(cause), "RpcClientError");
}
