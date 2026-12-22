import { Option } from "effect";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useQuery } from "#client/resultState.ts";
import type { Notes } from "#test/notes/Notes.ts";
import { Titles } from "#test/notes/Titles.tsx";

export function Everything({ notes }: { readonly notes: ContractClient<typeof Notes> }) {
	const query = useQuery(notes.everything.query());
	return (
		<main>
			<h1>Everybody's notes</h1>
			{query.denied ? <p role="alert">You may no longer see these notes.</p> : <Titles notes={Option.getOrElse(query.data, () => [])} />}
		</main>
	);
}
