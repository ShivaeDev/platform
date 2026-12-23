import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useAction } from "#client/resultState.ts";
import type { Notes } from "#test/notes/Notes.ts";

interface DeletionOptions {
	readonly concurrent?: boolean;
	readonly failures?: { readonly NotFound: "silent" };
	readonly onFailure?: () => void;
	readonly onSuccess?: () => void;
}

export function useDeletion(notes: ContractClient<typeof Notes>, options: DeletionOptions) {
	return useAction(notes.remove, {
		...options,
		notices: {
			onSuccess: (removed) => ({
				action: { label: `Undo ${removed.title}`, run: notes.restore.run({ note: removed }) },
				expiresIn: "1 minute",
				message: `Deleted ${removed.title}`,
			}),
		},
	});
}
