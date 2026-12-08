import { Cause, Option, Predicate } from "effect";
import { type ReactNode, useContext } from "react";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { FailureHostContext } from "#client/FailureHostContext.ts";
import { defaultFailureHost } from "#client/notices.ts";
import { unexpectedFailure } from "#client/unexpectedFailure.ts";

// A failure shown in place uses the words a notice would: the error's own message for a shared rejection or one the app declared, the
// host's wording otherwise.
export function useFailureWording(): (cause: Cause.Cause<unknown>) => ReactNode {
	const host = useContext(FailureHostContext) ?? defaultFailureHost;
	return (cause) => {
		const error = Option.getOrUndefined(Cause.findErrorOption(cause));
		return failureKind(error) !== "framework" && Predicate.hasProperty(error, "message") && Predicate.isString(error.message) && error.message !== ""
			? error.message
			: host.word(unexpectedFailure(cause));
	};
}
