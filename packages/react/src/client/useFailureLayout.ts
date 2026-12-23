import { useAtom, useAtomValue } from "@effect/atom-react";
import { Cause, Option, Predicate } from "effect";
import { useContext } from "react";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { newerPage, takeNewerPage } from "@shivaedev/contract/newerPage.ts";
import { FailureHostContext } from "#client/FailureHostContext.ts";
import { newerPageWords } from "#client/newerPageWords.ts";
import { defaultFailureHost } from "#client/notices.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { unexpectedFailure } from "#client/unexpectedFailure.ts";

interface Failed {
	readonly cause: Cause.Cause<unknown>;
	readonly heading?: string | undefined;
	readonly retry: (() => void) | undefined;
	readonly retrying: boolean;
}

function ownMessage(error: unknown): string {
	const worded = failureKind(error) !== "framework" && Predicate.hasProperty(error, "message") && Predicate.isString(error.message);
	return worded ? String(error.message) : "";
}

// A failure shown in place uses the words a notice would: the error's own message for a shared rejection or one the app declared, the
// host's wording otherwise.
export function useFailureLayout(): (failed: Failed) => FailureLayout {
	const host = useContext(FailureHostContext) ?? defaultFailureHost;
	const page = useAtomValue(newerPage);
	const [taken, take] = useAtom(takeNewerPage);
	return ({ cause, retry, ...failed }) => {
		const own = ownMessage(Option.getOrUndefined(Cause.findErrorOption(cause)));
		const failure = unexpectedFailure(cause);
		const layout = { ...failed, action: "Retry", error: Cause.squash(cause), message: own === "" ? host.word(failure) : own };
		if (own === "" && failure.kind === "outdated" && page !== undefined) {
			return { ...layout, action: newerPageWords[page.by].action, retry: () => take(), retrying: taken.waiting };
		}
		return retry === undefined ? layout : { ...layout, retry };
	};
}
