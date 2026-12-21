import { type Cause, Option } from "effect";
import { createElement, Fragment, type ReactNode } from "react";
import type { Unhandled } from "#client/failures.ts";
import type { QueryState } from "#client/resultState.ts";
import { useFailureWording } from "#client/useFailureWording.ts";
import { useQueryDefect } from "#client/useQueryDefect.ts";

export interface FailureLayout {
	readonly error: unknown;
	readonly heading?: string | undefined;
	readonly message: ReactNode;
	readonly retry?: () => void;
	readonly retrying: boolean;
}

export function FailureMessage({ message, retry, retrying }: Omit<FailureLayout, "error" | "heading">): ReactNode {
	if (retry === undefined) {
		return createElement("p", { role: "alert" }, message);
	}
	return createElement(
		"p",
		{ role: "alert" },
		message,
		" ",
		createElement("button", { disabled: retrying, onClick: retry, type: "button" }, "Retry"),
	);
}

function defaultLoading(query: QueryState<unknown, unknown>): ReactNode {
	return createElement("p", { role: "status" }, query.refreshing ? "Refreshing…" : "Loading…");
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
	const word = useFailureWording();
	const defect = useQueryDefect(query);
	const loading = props.loading ?? defaultLoading;
	function failed(cause: Cause.Cause<unknown>, retry: () => void) {
		return createElement(FailureMessage, { message: word(cause), retry, retrying: query.pending });
	}
	const refused = Option.map(Option.all([query.refusal, query.cause]), ([refusal, cause]) =>
		props.failure === undefined ? failed(cause, query.refresh) : props.failure(refusal, query),
	);
	// A defect carries no typed error, so the application's `failure` cannot render it.
	const failure = Option.isSome(defect) ? Option.some(failed(defect.value.cause, defect.value.retry)) : refused;
	return createElement(
		Fragment,
		null,
		Option.isSome(query.data) ? content(query.data.value, query) : null,
		query.pending || (Option.isNone(query.data) && Option.isNone(failure)) ? loading(query) : null,
		Option.getOrNull(failure),
	);
}
