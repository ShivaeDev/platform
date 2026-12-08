import { type Cause, Option } from "effect";
import { createElement, Fragment, type ReactNode } from "react";
import { rethrowQueryDefect } from "#client/adapters/rethrowQueryDefect.ts";
import type { Unhandled } from "#client/failures.ts";
import type { QueryState } from "#client/resultState.ts";
import { useFailureWording } from "#client/useFailureWording.ts";

export interface FailureLayout {
	readonly error: unknown;
	readonly heading?: string | undefined;
	readonly message: ReactNode;
	readonly retry?: () => void;
	readonly retrying: boolean;
}

function failureParagraph({ message, retry, retrying }: Omit<FailureLayout, "error" | "heading">): ReactNode {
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

export function FailureMessage({ heading, ...failure }: Omit<FailureLayout, "error">): ReactNode {
	return heading === undefined
		? failureParagraph(failure)
		: createElement(Fragment, null, createElement("h1", null, heading), failureParagraph(failure));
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
	const loading = props.loading ?? defaultLoading;
	const error = Option.flatMap(query.cause, (cause) => {
		rethrowQueryDefect(cause);
		return Option.map(query.refusal, (refusal) => ({ cause, refusal }));
	});
	function failure({ cause, refusal }: { readonly cause: Cause.Cause<E>; readonly refusal: Exclude<E, { readonly _tag: "RpcClientError" }> }) {
		return props.failure === undefined
			? createElement(FailureMessage, { message: word(cause), retry: query.refresh, retrying: query.pending })
			: props.failure(refusal, query);
	}
	return createElement(
		Fragment,
		null,
		Option.isSome(query.data) ? content(query.data.value, query) : null,
		query.pending || (Option.isNone(query.data) && Option.isNone(error)) ? loading(query) : null,
		Option.isSome(error) ? failure(error.value) : null,
	);
}
