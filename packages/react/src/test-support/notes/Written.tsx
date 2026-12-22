import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import type { Notes } from "#test/notes/Notes.ts";

export function Written({ notes }: { readonly notes: ContractClient<typeof Notes> }) {
	return <QueryView content={(all) => <output aria-label="Written">You wrote {all.length} notes</output>} query={useQuery(notes.list.query())} />;
}
