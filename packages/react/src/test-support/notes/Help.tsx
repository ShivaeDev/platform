import { Option } from "effect";
import { useQuery } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";
import { Notes } from "#test/notes/Notes.ts";

// Everybody may read this page, so it asks for notes that only a signed-in person can have.
export function Help() {
	const notes = useClient(Notes);
	const list = useQuery(notes.list.query());
	const count = Option.match(list.data, { onNone: () => "Sign in to see your notes.", onSome: ({ length }) => `You have ${length} notes.` });
	return (
		<main>
			<h1>How it works</h1>
			<p>{count}</p>
		</main>
	);
}
