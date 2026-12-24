import { Navigate } from "@tanstack/react-router";
import { Cause, Option, Predicate } from "effect";
import { useState } from "react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { AdminButton } from "#client/AdminButton.tsx";
import { Confirmation } from "#client/Confirmation.tsx";
import type { PersonDetail } from "#users/List.ts";
import { UsersPage } from "#users/Page.ts";

function failureText(cause: Cause.Cause<unknown>): string {
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	if (Predicate.isTagged(error, "LastRoleAssigner")) {
		return "The last user who can manage users cannot be deleted. Give another user the same role first.";
	}
	if (Predicate.isTagged(error, "Forbidden")) {
		return "Permission required to delete users.";
	}
	if (Predicate.isTagged(error, "NotFound")) {
		return "This user no longer exists.";
	}
	return "Could not delete the user. Try again.";
}

export function DeletePerson({ detail }: { readonly detail: PersonDetail }) {
	if (!detail.canDelete) {
		return null;
	}
	return <Deletion user={detail.user} />;
}

function Deletion({ user }: Pick<PersonDetail, "user">) {
	const [selected, select] = useState<PersonDetail["user"]>();
	const deletion = useAction(useClient(UsersPage.contract).delete, {
		silent: true,
	});
	if (Option.isSome(deletion.data)) {
		return <Navigate replace to={UsersPage.path} />;
	}
	return (
		<div className="space-y-4">
			<AdminButton aria-label={`Delete ${user.email}`} disabled={deletion.pending} onClick={() => select(user)}>
				Delete this account
			</AdminButton>
			{Option.match(deletion.cause, {
				onNone: () => null,
				onSome: (cause) => (
					<p className="text-destructive text-sm" role="alert">
						{failureText(cause)}
					</p>
				),
			})}
			<Confirmation
				confirm={deletion.pending ? "Deleting…" : "Confirm delete"}
				label="Confirm user deletion"
				onCancel={() => select(undefined)}
				onConfirm={({ id }) => deletion.dispatch({ userId: id })}
				pending={deletion.pending}
				question={({ email }) => `Delete ${email}? Their data is erased and they are signed out everywhere.`}
				selected={selected}
			/>
		</div>
	);
}
