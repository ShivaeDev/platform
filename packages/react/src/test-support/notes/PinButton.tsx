import { useAction } from "#client/resultState.ts";
import { useClient } from "#client/useClient.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";

export function PinButton({ note: { id, pinned } }: { readonly note: Note }) {
	const notes = useClient(Notes);
	const word = pinned ? "Unpin" : "Pin";
	const change = useAction(
		{ run: () => (pinned ? notes.unpin : notes.pin).run({ id }), runtime: notes.pin.runtime },
		{ failures: { NoteLocked: ({ message }) => ({ message: `${word}: ${message}` }), NoteSyncing: "message" } },
	);
	return (
		<button disabled={change.pending} onClick={() => change.dispatch(undefined)} type="button">
			{word}
		</button>
	);
}
