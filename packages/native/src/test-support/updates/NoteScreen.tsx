import { NoticeHost } from "@shivaedev/react/client/notices.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import type { NotesClient } from "#test/updates/removals.ts";

function RemoveNote({ client }: { readonly client: NotesClient }) {
	const { dispatch } = useAction(client.api.notes.remove);
	return (
		<button onClick={() => dispatch({ id: 1 })} type="button">
			Remove note
		</button>
	);
}

// One screen of the notes app, the same on the web and on a phone, where a person removes a note.
export function NoteScreen({ client }: { readonly client: NotesClient }) {
	return (
		<NoticeHost>
			<main>
				<RemoveNote client={client} />
			</main>
		</NoticeHost>
	);
}
