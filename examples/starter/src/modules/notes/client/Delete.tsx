import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { Button } from "#client/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "#client/ui/dialog.tsx";
import type { Notes } from "#generated/modules/notes/Notes.ts";
import type { Note } from "#modules/notes/model.ts";

export function NoteDelete({
	client,
	note,
	onDeleted,
	saving,
}: {
	readonly client: ContractClient<typeof Notes>;
	readonly note: typeof Note.Type;
	readonly onDeleted: () => void;
	readonly saving: boolean;
}) {
	const action = useAction(client.delete, { onSuccess: onDeleted });
	return (
		<Dialog>
			<DialogTrigger disabled={saving || action.pending} render={<Button variant="outline" />}>
				Delete note
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Delete this note?</DialogTitle>
					<DialogDescription>This cannot be undone.</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<Button disabled={saving || action.pending} onClick={() => action.dispatch({ id: note.id, version: note.version })} variant="destructive">
						{action.pending ? "Deleting…" : "Delete"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
