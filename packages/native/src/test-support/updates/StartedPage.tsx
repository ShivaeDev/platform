import { NoteScreen } from "#test/updates/NoteScreen.tsx";
import type { NotesClient } from "#test/updates/removals.ts";

export function StartedPage({ blank, client }: { readonly blank: boolean; readonly client: NotesClient }) {
	if (blank) {
		return null;
	}
	return <NoteScreen client={client} />;
}
