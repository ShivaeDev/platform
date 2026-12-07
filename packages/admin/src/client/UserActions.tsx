import type { DirectoryUser } from "@shivaedev/identity/users.ts";
import { UserCell } from "#client/UserCell.tsx";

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
		<button
			aria-label={`Delete ${user.email}`}
			className="rounded-md border px-3 py-2 disabled:opacity-50"
			disabled={pending}
			onClick={() => select(user)}
			type="button"
		>
			Delete
		</button>
	);
}

export function UserActions({ canDeleteUsers, ...controls }: DeletionControls & { readonly canDeleteUsers: boolean }) {
	if (!canDeleteUsers) {
		return null;
	}
	return (
		<UserCell label="Actions">
			<DeleteUser {...controls} />
		</UserCell>
	);
}
