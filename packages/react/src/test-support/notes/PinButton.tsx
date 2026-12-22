import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useAction } from "#client/resultState.ts";
import type { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";

interface PinButtonProps {
	readonly note: Note;
	readonly notes: ContractClient<typeof Notes>;
}

export function PinButton({ note: { id, pinned }, notes }: PinButtonProps) {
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
