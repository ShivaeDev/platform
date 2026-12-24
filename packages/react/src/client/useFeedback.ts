import { Cause, Option, Result } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import { useContext, useMemo } from "react";
import type { FieldRejection } from "@shivaedev/form/fieldRejection.ts";
import { reportBrowserError } from "#client/adapters/useBrowserErrors.ts";
import { FailureHostContext } from "#client/FailureHostContext.ts";
import { type Decision, decide } from "#client/failureDecision.ts";
import type { FailureChoices } from "#client/failures.ts";
import { NoticeContext } from "#client/NoticeContext.ts";
import { unexpectedFailure } from "#client/unexpectedFailure.ts";
import { publishNotice } from "#noticeStore.ts";
import type { NoticeDescriptor } from "#noticeTypes.ts";

const nothing = { _tag: "silent" } as const;

// An operation's owner presents each settled invocation once, so a failure reaches the screen or the failure host once however many
// components read the same result. A later try that succeeds means the problem is solved, so the failure notices from before it go.
// Those of a press that ran beside it stay, because that one is still not done.
export function useFeedback<R, E>(runtime: Atom.AtomRuntime<R, E> | undefined) {
	const store = useContext(NoticeContext);
	const host = useContext(FailureHostContext);
	return useMemo(() => {
		const published = new Set<() => void>();
		function track(dismiss: (() => void) | undefined) {
			if (dismiss) {
				published.add(dismiss);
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
			failed: (
				cause: Cause.Cause<unknown>,
				input: unknown,
				choices: FailureChoices,
				field?: (error: unknown) => FieldRejection<string> | undefined,
			): Decision<R> => {
				const error = Cause.findErrorOption(cause);
				if (Option.isNone(error)) {
					crashed(cause, choices);
					return nothing;
				}
				const decision = decide<R>(error.value, input, choices, field);
				if (decision._tag === "notice" && runtime) {
					track(publishNotice(store, runtime, decision.descriptor, "rejection"));
				} else if (decision._tag === "unexpected") {
					track(host?.report(unexpectedFailure(cause)));
				}
				return decision;
			},
			standing: (): readonly (() => void)[] => [...published],
			succeeded: (descriptor: NoticeDescriptor<R> | undefined, solved: Iterable<() => void> = published) => {
				for (const dismiss of solved) {
					published.delete(dismiss);
					dismiss();
				}
				if (runtime) {
					publishNotice(store, runtime, descriptor, "success");
				}
			},
		};
	}, [host, runtime, store]);
}
