import { Cause, Option, Predicate } from "effect";
import { RpcClientError } from "effect/rpc/RpcClientError";
import { newerPageNow } from "@shivaedev/contract/newerPage.ts";
import { UNEXPECTED_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import { isAuthUnavailable, isInternalServerError, isServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { newerPageWords } from "#newerPageWords.ts";

export interface UnexpectedFailure {
	readonly cause: Cause.Cause<unknown>;
	readonly kind: "connection" | "outdated" | "tooLarge" | "unavailable" | "unexpected";
	readonly message: string;
}

const UNREACHABLE = "Could not reach the server. Check your connection and try again.";
const MESSAGE_TOO_BIG = 1009;

export function unexpectedFailure(cause: Cause.Cause<unknown>): UnexpectedFailure {
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	if (error instanceof RpcClientError && error.reason._tag === "SocketCloseError" && error.reason.code === MESSAGE_TOO_BIG) {
		return { cause, kind: "tooLarge", message: "What you sent is too large for the server. Try again with something smaller." };
	}
	if (Predicate.isTagged(error, "RpcClientError") || Predicate.isTagged(error, "WebSocketRequired")) {
		return { cause, kind: "connection", message: UNREACHABLE };
	}
	// These messages come from the server's handler edge, which has already redacted them.
	if (isServiceUnavailable(error) || isAuthUnavailable(error)) {
		return { cause, kind: "unavailable", message: error.message };
	}
	// A page from before a deployment may ask for what the new host no longer knows, and no try of it can work.
	const newer = newerPageNow();
	if (newer?.hostIsAhead) {
		return { cause, kind: "outdated", message: newerPageWords[newer.by].failed };
	}
	if (isInternalServerError(error)) {
		return { cause, kind: "unexpected", message: error.message };
	}
	return { cause, kind: "unexpected", message: UNEXPECTED_WORDING };
}

export function unloadedPage(): UnexpectedFailure {
	const failure = unexpectedFailure(Cause.empty);
	return failure.kind === "outdated" ? failure : { ...failure, kind: "connection", message: UNREACHABLE };
}
