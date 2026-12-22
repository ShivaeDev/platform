import { useMemo } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { usePendingCommand } from "#client/pendingCommand.ts";
import type { Notes } from "#test/notes/Notes.ts";
import type { Note } from "#test/notes/Store.ts";

interface PinSwitchProps {
	readonly note: Note;
	readonly notes: ContractClient<typeof Notes>;
}

export function PinSwitch({ note: { id, pinned, title }, notes }: PinSwitchProps) {
	const command = useMemo(
		() => ({ run: (wanted: boolean) => (wanted ? notes.pin : notes.unpin).run({ id }), runtime: notes.pin.runtime }),
		[id, notes],
	);
	const pin = usePendingCommand(command, {
		failures: { NoteLocked: "message", NoteSyncing: "message" },
		value: pinned,
		wanted: (wanted) => wanted,
	});
	return (
		<button aria-checked={pin.value} disabled={pin.pending} onClick={() => pin.dispatch(!pin.value)} role="switch" type="button">
			Pin {title}
		</button>
	);
}
