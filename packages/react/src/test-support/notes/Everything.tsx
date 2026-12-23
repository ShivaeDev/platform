import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import type { LoadedQueryState } from "#client/useLoaderQuery.ts";
import type { Notes } from "#test/notes/Notes.ts";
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

interface EverythingProps<E> extends FoundProps<E> {
	readonly notes: ContractClient<typeof Notes>;
}

export function Everything<E>({ notes, query }: EverythingProps<E>) {
	return (
		<main>
			<h1>Everybody's notes</h1>
			<Found query={query} />
			<section aria-label="Total">
				<QueryView content={(all) => `${all.length} notes`} query={useQuery(notes.everything.query())} />
			</section>
		</main>
	);
}
