import { QueryView } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";

export function SameNotebook({ note: { id, notebook } }: { readonly note: Note }) {
	return (
		<section aria-label="Same notebook">
			<QueryView
				content={(all) =>
					all
						.filter((other) => other.notebook === notebook && other.id !== id)
						.map(({ title }) => title)
						.join(", ")
				}
				query={useQuery(useClient(Notes).list.query())}
			/>
		</section>
	);
}
