import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { ActionOutcome } from "#client/ActionOutcome.ts";
import { AdminSelect } from "#client/AdminSelect.tsx";
import { roleRefusal } from "#client/refusalText.ts";
import { useRoleName } from "#client/useRoleName.ts";
import type { PersonDetail } from "#users/List.ts";
import { UsersPage } from "#users/Page.ts";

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
		<div className="space-y-2">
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
			<ActionOutcome action={change} failed={roleRefusal} />
		</div>
	);
}
