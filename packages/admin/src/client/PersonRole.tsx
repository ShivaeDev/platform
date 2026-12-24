import { Cause, Option, Predicate } from "effect";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { AdminSelect } from "#client/AdminSelect.tsx";
import { useRoleName } from "#client/useRoleName.ts";
import type { PersonDetail } from "#users/List.ts";
import { UsersPage } from "#users/Page.ts";

function failureText(cause: Cause.Cause<unknown>): string {
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	if (Predicate.isTagged(error, "LastRoleAssigner")) {
		return "The last user who can assign roles cannot be removed. Assign another user permission to change roles first.";
	}
	if (Predicate.isTagged(error, "Forbidden")) {
		return "Permission required to assign roles.";
	}
	return "Could not change the role. Try again.";
}

export function PersonRole({ detail }: { readonly detail: PersonDetail }) {
	const roleName = useRoleName();
	if (!detail.canChangeRoles) {
		return roleName(detail.user.role);
	}
	return <RoleChoice detail={detail} />;
}

function RoleChoice({ detail: { roles, user } }: { readonly detail: PersonDetail }) {
	const roleName = useRoleName();
	const change = useAction(useClient(UsersPage.contract).changeRole, { silent: true });
	return (
		<>
			<AdminSelect
				aria-label={`Role for ${user.email}`}
				disabled={change.pending}
				onChange={(event) => change.dispatch({ role: event.target.value, userId: user.id })}
				value={user.role}
			>
				{roles.map((role) => (
					<option key={role} value={role}>
						{roleName(role)}
					</option>
				))}
			</AdminSelect>
			{Option.match(change.cause, {
				onNone: () => null,
				onSome: (cause) => (
					<p className="text-destructive mt-2" role="alert">
						{failureText(cause)}
					</p>
				),
			})}
		</>
	);
}
