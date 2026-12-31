import { Navigate } from "@tanstack/react-router";
import { Option } from "effect";
import { useState } from "react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { ActionOutcome } from "#client/ActionOutcome.ts";
import { AdminButton } from "#client/AdminButton.ts";
import { Confirmation } from "#client/Confirmation.tsx";
import { deletionRefusal } from "#client/refusalText.ts";
import type { PersonDetail } from "#users/List.ts";
import { UsersPage } from "#users/Page.ts";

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
			<ActionOutcome action={deletion} failed={deletionRefusal} />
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
