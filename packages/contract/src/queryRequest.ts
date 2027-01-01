import type * as Atom from "effect/reactivity/Atom";

export interface QueryRequest {
	readonly name: string;
	readonly payload: unknown;
	readonly subject: string | undefined;
}

const requests = new WeakMap<Atom.Atom<unknown>, QueryRequest>();

export function rememberRequest(query: Atom.Atom<unknown>, request: QueryRequest | undefined): void {
	if (request !== undefined) {
		requests.set(query, request);
	}
}

// What a bound query asks for. An atom the application made itself has no answer here.
export function queryRequest(query: Atom.Atom<unknown>): QueryRequest | undefined {
	return requests.get(query);
}
