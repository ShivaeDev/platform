import { useAction } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";

export function ClearText({ note: { id, title, version } }: { readonly note: Note }) {
	const clear = useAction(useClient(Notes).save, {
		failures: {
			NoteLocked: ({ message }, { title: name }) => ({ message: `${name} still has its text. ${message}` }),
			NoteSyncing: "silent",
			TitleTaken: "message",
		},
		notices: { onSuccess: (saved) => ({ message: `Cleared the text of ${saved.title}` }) },
	});
	return (
		<button disabled={clear.pending} onClick={() => clear.dispatch({ id, text: "", title, version })} type="button">
			Clear text
		</button>
	);
}
