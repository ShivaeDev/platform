import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { Button } from "#client/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "#client/ui/dialog.tsx";
import { Notes } from "#generated/modules/notes/Notes.ts";
import type { Note } from "#modules/notes/model.ts";

export function NoteDelete({
	note,
	onDeleted,
	saving,
}: {
	readonly note: typeof Note.Type;
	readonly onDeleted: () => void;
	readonly saving: boolean;
}) {
	const action = useAction(useClient(Notes).delete, { onSuccess: onDeleted });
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
