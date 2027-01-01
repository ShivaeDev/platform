import type * as Atom from "effect/reactivity/Atom";
import type { UiAtom } from "effect/ui";
import type { Queries as Atoms } from "#ui/answers.ts";

// What a component names in its `reads`, such as `AtComputer`, a page asks for by the same name.
type Shared = Pick<UiAtom.Shared<string, unknown>, "atom" | "name">;
export type Queries = Readonly<Record<string, Atoms[string] | Shared>>;
export type AtomOf<TQuery> = [0] extends [1 & TQuery]
	? TQuery
	: TQuery extends { readonly atom: infer TAtom extends Atom.Atom<unknown> }
		? TAtom
		: TQuery;

function isShared(query: Queries[string]): query is Shared {
	return query !== null && "atom" in query;
}

export function atomsOf(queries: Queries): Atoms {
	return Object.fromEntries(Object.entries(queries).map(([name, query]) => [name, isShared(query) ? query.atom : query]));
}
