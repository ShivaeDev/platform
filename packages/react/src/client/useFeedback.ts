import { Cause, type Effect, Equal, Option, Result } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import { useContext, useMemo } from "react";
import { reportBrowserError } from "@shivaedev/client/adapters/browserErrors.ts";
import type { FailureChoices } from "@shivaedev/client/failureChoices.ts";
import { type UnexpectedFailure, unexpectedFailure } from "@shivaedev/client/unexpectedFailure.ts";
import type { FieldRejection } from "@shivaedev/form/fieldRejection.ts";
import { FailureHostContext } from "#client/FailureHostContext.ts";
import { type Decision, decide } from "#client/failureDecision.ts";
import { NoticeContext } from "#client/NoticeContext.ts";
import { publishNotice } from "#noticeStore.ts";
import type { NoticeDescriptor } from "#noticeTypes.ts";

const nothing = { _tag: "silent" } as const;

interface Answers {
	readonly field?: (error: unknown) => FieldRejection<string> | undefined;
	readonly retry?: Effect.Effect<void>;
}

function canRetry({ kind }: UnexpectedFailure) {
	return kind === "connection" || kind === "unavailable";
}

// An operation's owner presents each settled invocation once, so a failure reaches the screen or the failure host once however many
// components read the same result. A later try that succeeds means the problem is solved, so the failure notices from before it go.
// Those of a press that ran beside it stay, because that one is still not done, and so does one that
// offers Try again until its own input has an answer, or a drink that was not saved would look saved as soon as the next one is.
export function useFeedback<R, E>(runtime: Atom.AtomRuntime<R, E> | undefined) {
	const store = useContext(NoticeContext);
	const host = useContext(FailureHostContext);
	return useMemo(() => {
		const published = new Set<() => void>();
		const unsent = new Map<() => void, unknown>();
		function track(dismiss: (() => void) | undefined) {
			if (dismiss) {
				published.add(dismiss);
			}
		}
		function solve(dismissals: Iterable<() => void>) {
			for (const dismiss of dismissals) {
				published.delete(dismiss);
				unsent.delete(dismiss);
				dismiss();
			}
		}
		function unsentWith(input: unknown) {
			return [...unsent].filter(([, other]) => Equal.equals(other, input)).map(([dismiss]) => dismiss);
		}
		function unexpected(cause: Cause.Cause<unknown>, input: unknown, retry: Effect.Effect<void> | undefined) {
			const failure = unexpectedFailure(cause);
			if (retry === undefined || !canRetry(failure)) {
				track(host?.report(failure));
				return;
			}
			const dismiss = host?.report(failure, retry);
			if (dismiss) {
				unsent.set(dismiss, input);
			}
		}
		function crashed(cause: Cause.Cause<unknown>, { silent }: FailureChoices) {
			const defect = Cause.findDefect(cause);
			if (Result.isFailure(defect)) {
				return;
			}
			reportBrowserError("error", defect.success);
			if (!silent) {
				track(host?.report(unexpectedFailure(cause)));
			}
		}
		return {
			failed: (cause: Cause.Cause<unknown>, input: unknown, choices: FailureChoices, { field, retry }: Answers = {}): Decision<R> => {
				solve(unsentWith(input));
				const error = Cause.findErrorOption(cause);
				if (Option.isNone(error)) {
					crashed(cause, choices);
					return nothing;
				}
				const decision = decide<R>(error.value, input, choices, field);
				if (decision._tag === "notice" && runtime) {
					track(publishNotice(store, runtime, decision.descriptor, "rejection"));
				} else if (decision._tag === "unexpected") {
					unexpected(cause, input, retry);
				}
				return decision;
			},
			standing: (input: unknown): readonly (() => void)[] => [...published, ...unsentWith(input)],
			succeeded: (descriptor: NoticeDescriptor<R> | undefined, solved: Iterable<() => void> = published) => {
				solve(solved);
				if (runtime) {
					publishNotice(store, runtime, descriptor, "success");
				}
			},
		};
	}, [host, runtime, store]);
}
