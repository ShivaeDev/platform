import { usePendingCommand } from "#client/pendingCommand.ts";
import { useClient } from "#client/useClient.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";

export function PinSwitch({ note: { id, pinned, title } }: { readonly note: Note }) {
	const notes = useClient(Notes);
	const pin = usePendingCommand(
		{ run: (wanted: boolean) => (wanted ? notes.pin : notes.unpin).run({ id }), runtime: notes.pin.runtime },
		{ failures: { NoteLocked: "message", NoteSyncing: "message" }, value: pinned, wanted: (wanted) => wanted },
	);
	return (
		<button aria-checked={pin.value} disabled={pin.pending} onClick={() => pin.dispatch(!pin.value)} role="switch" type="button">
			Pin {title}
		</button>
	);
}
