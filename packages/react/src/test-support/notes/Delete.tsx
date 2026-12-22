import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useAction } from "#client/resultState.ts";
import type { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";

interface DeleteNoteProps {
	readonly note: Note;
	readonly notes: ContractClient<typeof Notes>;
}

export function DeleteNote({ note: { id, title }, notes }: DeleteNoteProps) {
	const remove = useAction(notes.remove, {
		notices: {
			onSuccess: (removed) => ({
				action: { label: `Undo ${removed.title}`, run: notes.restore.run({ note: removed }) },
				expiresIn: "1 minute",
				message: `Deleted ${removed.title}`,
			}),
		},
	});
	return (
		<button disabled={remove.pending} onClick={() => remove.dispatch({ id })} type="button">
			Delete {title}
		</button>
	);
}
