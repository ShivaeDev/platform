import { Predicate } from "effect";
import { chosenFailure } from "@shivaedev/client/chosenFailure.ts";
import type { FailureChoices } from "@shivaedev/client/failureChoices.ts";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { isNotFound, isTransientFailure } from "@shivaedev/errors/taxonomy.ts";
import type { FieldRejection } from "@shivaedev/form/fieldRejection.ts";
import { wordsOf } from "@shivaedev/kit/pressing/wordsOf.ts";
import type { NoticeDescriptor } from "#noticeTypes.ts";

export type Decision<R = never> =
	| { readonly _tag: "field"; readonly rejection: FieldRejection<string> }
	| { readonly _tag: "notice"; readonly descriptor: NoticeDescriptor<R> }
	| { readonly _tag: "silent" }
	| { readonly _tag: "unexpected" };

const silent = { _tag: "silent" } as const;
const unexpected = { _tag: "unexpected" } as const;

function isFieldRejection(value: object): value is FieldRejection<string> {
	return (
		Predicate.hasProperty(value, "field")
		&& (Predicate.isString(value.field) || Array.isArray(value.field))
		&& Predicate.hasProperty(value, "message")
		&& Predicate.isString(value.message)
	);
}

function isDescriptor<R>(value: object): value is NoticeDescriptor<R> {
	return Predicate.hasProperty(value, "message");
}

function outcome<R>(value: unknown): Decision<R> {
	if (!Predicate.isObject(value)) {
		return silent;
	}
	if (isFieldRejection(value)) {
		return { _tag: "field", rejection: value };
	}
	return isDescriptor<R>(value) ? { _tag: "notice", descriptor: value } : silent;
}

// A rejection the app declared is the answer the server chose, so reading again brings the same one unless its class marks it transient,
// and a row that is gone stays gone; any other failure may read differently.
export function defaultRetry<A>(error: unknown, retry: A): A | undefined {
	const settled = isNotFound(error) || (failureKind(error) === "app" && !isTransientFailure(error));
	return settled ? undefined : retry;
}

// The app's handler for the tag wins, then a field the form owns, then the server's message for a request rejection; anything else
// belongs to the application's failure host.
export function decide<R>(
	error: unknown,
	input: unknown,
	choices: FailureChoices,
	field?: (error: unknown) => FieldRejection<string> | undefined,
): Decision<R> {
	const chosen = chosenFailure(error, input, choices);
	if (chosen !== undefined) {
		if (chosen._tag === "silent") {
			return silent;
		}
		return chosen._tag === "message" ? { _tag: "notice", descriptor: { message: chosen.message } } : outcome<R>(chosen.outcome);
	}
	const routed = field?.(error);
	if (routed !== undefined) {
		return { _tag: "field", rejection: routed };
	}
	return failureKind(error) === "request" ? { _tag: "notice", descriptor: { message: wordsOf(error) } } : unexpected;
}
