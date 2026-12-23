import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";
import { Notes } from "#test/notes/Notes.ts";

export function Written() {
	return (
		<QueryView
			content={(all) => <output aria-label="Written">You wrote {all.length} notes</output>}
			query={useQuery(useClient(Notes).list.query())}
		/>
	);
}
