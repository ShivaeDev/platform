import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";
import { Notebooks } from "#test/notes/Notebooks.tsx";
import { Notes } from "#test/notes/Notes.ts";

export function NotebooksPage() {
	return (
		<main>
			<QueryView
				content={() => (
					<>
						<h1>Your notebooks</h1>
						<Notebooks />
					</>
				)}
				query={useQuery(useClient(Notes).list.query())}
			/>
		</main>
	);
}
