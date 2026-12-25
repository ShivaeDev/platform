import { Cause, Predicate, Schema } from "effect";
import { redact } from "@shivaedev/errors/redact.ts";
import { JobFailure } from "#JobFailure.ts";

function messageOf(error: unknown): string | undefined {
	const message = Predicate.hasProperty(error, "message") ? error.message : error;
	return Predicate.isString(message) && message.trim() !== "" ? message : undefined;
}

function summary(error: unknown): string {
	const message = messageOf(error);
	if (message !== undefined) {
		return message;
	}
	if (Predicate.hasProperty(error, "_tag")) {
		const fields = Object.fromEntries(Object.entries(error).filter(([key]) => !["_tag", "message", "name", "stack", "cause"].includes(key)));
		return JSON.stringify(redact(fields));
	}
	return String(error);
}

// A database or HTTP client wraps what went wrong, so the message of the outermost error often says only that something did.
function rootCause(error: unknown): string | undefined {
	const seen = new Set<unknown>([error]);
	let found: string | undefined;
	let current = causeOf(error);
	while (current !== undefined && !seen.has(current)) {
		seen.add(current);
		found = messageOf(current) ?? found;
		current = causeOf(current);
	}
	return found;
}

function causeOf(error: unknown): unknown {
	return Predicate.hasProperty(error, "cause") ? error.cause : undefined;
}

export function failureOutput(cause: Cause.Cause<unknown>): typeof JobFailure.Encoded {
	const error = Cause.squash(cause);
	const tag = Predicate.hasProperty(error, "_tag") && typeof error._tag === "string" ? error._tag : "Error";
	const message = summary(error);
	const root = rootCause(error);
	return Schema.encodeSync(JobFailure)({ _tag: tag, message, ...(root === undefined || root === message ? {} : { rootCause: root }) });
}
