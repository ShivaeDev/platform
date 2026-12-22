import type { LoadedQueryState } from "#client/useLoaderQuery.ts";
import type { Note } from "#test/notes/Store.ts";
import { Titles } from "#test/notes/Titles.tsx";

interface EverythingProps<E> {
	readonly query: LoadedQueryState<readonly Note[], E>;
}

function Found<E>({ query: { data, denied } }: EverythingProps<E>) {
	if (denied) {
		return <p role="alert">You may no longer see these notes.</p>;
	}
	return <Titles notes={data} />;
}

export function Everything<E>({ query }: EverythingProps<E>) {
	return (
		<main>
			<h1>Everybody's notes</h1>
			<Found query={query} />
		</main>
	);
}
