import { Cause, Option, Predicate } from "effect";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { isForbidden, isInternalServerError, isNotFound, isTransientFailure } from "@shivaedev/errors/taxonomy.ts";
import { wordsOf } from "@shivaedev/kit/pressing/wordsOf.ts";
import { type ChosenFailure, chosenFailure } from "#chosenFailure.ts";
import type { FailureChoices } from "#failureChoices.ts";
import type { UnexpectedWords } from "#ui/toldFailure.ts";
import { unexpectedFailure } from "#unexpectedFailure.ts";

export interface ReadFailure {
	readonly crash?: string | undefined;
	readonly gone: boolean;
	readonly message: string;
	readonly outdated: boolean;
	readonly retries: boolean;
}

function errorIn(cause: Cause.Cause<unknown>) {
	return Option.getOrUndefined(Cause.findErrorOption(cause));
}

// Reading again brings the same answer where the server refused with a rejection of the app's own, unless its class calls it transient.
function canRetry(error: unknown) {
	return !isNotFound(error) && (failureKind(error) !== "app" || isTransientFailure(error));
}

function chosenWords(chosen: ChosenFailure | undefined) {
	if (chosen?._tag === "message") {
		return chosen.message;
	}
	return chosen?._tag === "outcome" ? wordsOf(chosen.outcome) : "";
}

export function readFailure(cause: Cause.Cause<unknown>, choices: FailureChoices, words: UnexpectedWords): ReadFailure {
	const error = errorIn(cause);
	const gone = isNotFound(error);
	const retries = canRetry(error);
	const chosen = chosenFailure(error, undefined, choices);
	const refused = chosenWords(chosen) || (failureKind(error) === "framework" ? "" : wordsOf(error));
	if (refused !== "") {
		return { gone, message: refused, outdated: false, retries };
	}
	const failure = unexpectedFailure(cause);
	return {
		crash: isInternalServerError(error) ? error.requestId : undefined,
		gone,
		message: words(failure),
		outdated: failure.kind === "outdated",
		retries,
	};
}

function isDenied(cause: Cause.Cause<unknown>): boolean {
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
