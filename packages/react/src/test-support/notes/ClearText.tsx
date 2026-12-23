import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useAction } from "#client/resultState.ts";
import type { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";

interface ClearTextProps {
	readonly note: Note;
	readonly notes: ContractClient<typeof Notes>;
}

export function ClearText({ note: { id, title, version }, notes }: ClearTextProps) {
	const clear = useAction(notes.save, {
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
