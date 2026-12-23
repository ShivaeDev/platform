import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import type { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";

interface SameNotebookProps {
	readonly note: Note;
	readonly notes: ContractClient<typeof Notes>;
}

export function SameNotebook({ note: { id, notebook }, notes }: SameNotebookProps) {
	return (
		<section aria-label="Same notebook">
			<QueryView
				content={(all) =>
					all
						.filter((other) => other.notebook === notebook && other.id !== id)
						.map(({ title }) => title)
						.join(", ")
				}
				query={useQuery(notes.list.query())}
			/>
		</section>
	);
}
