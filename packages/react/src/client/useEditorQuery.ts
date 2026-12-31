import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { FailureChoices } from "@shivaedev/client/failureChoices.ts";
import { useQueryState } from "#client/resultState.ts";

export type EditorQuery<TRow, TQueryError> = Atom.Atom<AsyncResult.AsyncResult<TRow, TQueryError>>;

// Only a query names its record by itself, so beside a `row` there has to be a `fixed`.
export type SourceOption<TShown, TLoaded, TRow, TQueryError> = { readonly loaded?: TLoaded; readonly row?: TShown } & ([TShown] extends [undefined]
	? { readonly query: EditorQuery<TRow, TQueryError> }
	: { readonly fixed: object; readonly loaded?: undefined; readonly query?: undefined; readonly row: TShown });

export type RowOf<TShown, TRow> = [TShown] extends [undefined] ? TRow : TShown;

const nothing: EditorQuery<unknown, unknown> = Atom.make(AsyncResult.initial());

// The row an editor's form starts from: the one it was given, the query's latest success, or the route's loaded row until the query has one.
export function useEditorQuery(config: {
	readonly loaded?: unknown;
	readonly query?: EditorQuery<unknown, unknown> | undefined;
	readonly queryFailures?: FailureChoices["failures"];
	readonly row?: unknown;
}) {
	const query = useQueryState(config.query ?? nothing, { failures: config.queryFailures, loaded: "loaded" in config });
	if (config.query === undefined) {
		return { query, row: Option.some(config.row) };
	}
	const row = Option.orElse(query.data, () => ("loaded" in config ? Option.some(config.loaded) : Option.none()));
	return { query, row };
}
