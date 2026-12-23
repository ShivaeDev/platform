import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";
import type { LoadedQueryState } from "#client/useLoaderQuery.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";
import { Titles } from "#test/notes/Titles.tsx";

interface FoundProps<E> {
	readonly query: LoadedQueryState<readonly Note[], E>;
}

function Found<E>({ query: { data, denied } }: FoundProps<E>) {
	if (denied) {
		return <p role="alert">You may no longer see these notes.</p>;
	}
	return <Titles notes={data} />;
}

export function Everything<E>({ query }: FoundProps<E>) {
	return (
		<main>
			<h1>Everybody's notes</h1>
			<Found query={query} />
			<section aria-label="Total">
				<QueryView content={(all) => `${all.length} notes`} query={useQuery(useClient(Notes).everything.query())} />
			</section>
		</main>
	);
}
