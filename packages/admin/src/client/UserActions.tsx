import type { DirectoryUser } from "@shivaedev/identity/users.ts";
import { AdminButton } from "#client/AdminButton.tsx";
import { AdminCell } from "#client/AdminTable.tsx";

interface DeletionControls {
	readonly pending: boolean;
	readonly select: (user: typeof DirectoryUser.Type) => void;
	readonly user: typeof DirectoryUser.Type;
	readonly viewerId: string;
}

function DeleteUser({ user, viewerId, pending, select }: DeletionControls) {
	// The viewer deletes their own account from their account settings, where it asks for their password.
	if (user.id === viewerId) {
		return null;
	}
	return (
		<AdminButton aria-label={`Delete ${user.email}`} disabled={pending} onClick={() => select(user)}>
			Delete
		</AdminButton>
	);
}

export function UserActions({ canDeleteUsers, ...controls }: DeletionControls & { readonly canDeleteUsers: boolean }) {
	if (!canDeleteUsers) {
		return null;
	}
	return (
		<AdminCell label="Actions">
			<DeleteUser {...controls} />
		</AdminCell>
	);
}
