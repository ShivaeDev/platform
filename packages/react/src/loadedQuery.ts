import { Option } from "effect";

interface QuerySnapshot<A> {
	readonly data: Option.Option<A>;
	readonly denied: boolean;
	readonly pending: boolean;
	readonly refresh: () => void;
	readonly stale: boolean;
}

export function loadedQuery<A>(query: QuerySnapshot<A>, loaded: A) {
	return {
		data: Option.getOrElse(query.data, () => loaded),
		denied: query.denied,
		pending: query.pending,
		refresh: query.refresh,
		refreshing: query.pending,
		stale: query.stale,
	};
}
