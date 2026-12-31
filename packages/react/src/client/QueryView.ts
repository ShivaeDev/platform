import { type Cause, Option } from "effect";
import { createElement, type ReactNode, useContext } from "react";
import type { Unhandled } from "@shivaedev/client/failureChoices.ts";
import { defaultRetry } from "#client/failureDecision.ts";
import { QueryLookContext } from "#client/QueryLookContext.ts";
import type { QueryState } from "#client/resultState.ts";
import { useFailureLayout } from "#client/useFailureLayout.ts";
import { useQueryDefect } from "#client/useQueryDefect.ts";

export interface FailureLayout {
	readonly action: string;
	readonly error: unknown;
	readonly heading?: string | undefined;
	readonly message: ReactNode;
	readonly retry?: (() => void) | undefined;
	readonly retrying: boolean;
}

type FailureRenderer<A, E> = (error: E, query: QueryState<A, E>) => ReactNode;

// A query that can fail with a rejection the app declared must say how to show it; the shared ones have a default.
export type QueryViewProps<A, E> = {
	readonly content: (data: A, query: QueryState<A, E>) => ReactNode;
	readonly loading?: ((query: QueryState<A, E>) => ReactNode) | undefined;
	readonly query: QueryState<A, E>;
} & ([Unhandled<E>] extends [never] ? { readonly failure?: FailureRenderer<A, E> | undefined } : { readonly failure: FailureRenderer<A, E> });

export function QueryView<A, E>(props: QueryViewProps<A, E>): ReactNode {
	const { content, query } = props;
	const layoutOf = useFailureLayout();
	const defect = useQueryDefect(query);
	const look = useContext(QueryLookContext);
	function failed(cause: Cause.Cause<unknown>, retry: (() => void) | undefined) {
		return createElement(look.failure, layoutOf({ cause, retry, retrying: query.pending }));
	}
	const refused = Option.map(Option.all([query.refusal, query.cause]), ([refusal, cause]) =>
		props.failure === undefined ? failed(cause, defaultRetry(refusal, query.refresh)) : props.failure(refusal, query),
	);
	// A defect carries no typed error, so the application's `failure` cannot render it.
	const failure = Option.isSome(defect) ? Option.some(failed(defect.value.cause, defect.value.retry)) : refused;
	if (Option.isSome(query.data) && !query.denied) {
		return createElement("div", { "aria-busy": query.pending, style: { display: "contents" } }, content(query.data.value, query));
	}
	return Option.getOrElse(failure, () => (props.loading === undefined ? createElement(look.loading) : props.loading(query)));
}
