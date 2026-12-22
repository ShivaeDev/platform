import { useContext } from "react";
import type { DirectoryUser } from "@shivaedev/identity/users.ts";
import { RoleNamesContext } from "#client/RoleNamesContext.ts";
import { Timestamp } from "#client/Timestamp.tsx";
import { UserActions } from "#client/UserActions.tsx";
import { UserCell } from "#client/UserCell.tsx";
import type { ChangeRoleInput } from "#users/ChangeRoleInput.ts";
import type { UsersList } from "#users/List.ts";

interface RoleControls {
	readonly dispatch: (input: ChangeRoleInput) => void;
	readonly pending: boolean;
	readonly select: (user: typeof DirectoryUser.Type) => void;
}

function UserRole({
	user,
	canChangeRoles,
	roles,
	pending,
	dispatch,
}: Omit<RoleControls, "select"> & {
	readonly user: typeof DirectoryUser.Type;
	readonly canChangeRoles: boolean;
	readonly roles: readonly string[];
}) {
	const names = useContext(RoleNamesContext);
	function nameOf(role: string) {
		return (Object.hasOwn(names, role) ? names[role] : undefined) ?? role;
	}
	if (!canChangeRoles) {
		return nameOf(user.role);
	}
	return (
		<select
			aria-label={`Role for ${user.email}`}
			className="bg-background max-w-full min-w-0 rounded-md border p-2 sm:max-w-none"
			disabled={pending}
			onChange={(event) => dispatch({ role: event.target.value, userId: user.id })}
			value={user.role}
		>
			{roles.map((role) => (
				<option key={role} value={role}>
					{nameOf(role)}
				</option>
			))}
		</select>
	);
}

function Username({ username }: { readonly username: string | undefined }) {
	if (username === undefined) {
		return null;
	}
	return (
		<span className="text-muted-foreground block">
			<span className="sr-only">Username: </span>
			{username}
		</span>
	);
}

function UserRow({ user, data, ...controls }: RoleControls & { readonly user: typeof DirectoryUser.Type; readonly data: UsersList }) {
	return (
		<tr className="block min-w-0 rounded-md border sm:table-row sm:rounded-none sm:border-0 sm:border-b">
			<UserCell label="Name">
				<span>{user.name}</span>
				<Username username={user.username} />
			</UserCell>
			<UserCell label="Email">{user.email}</UserCell>
			<UserCell label="Role">
				<UserRole {...controls} canChangeRoles={data.canChangeRoles} roles={data.roles} user={user} />
			</UserCell>
			<UserCell label="Signed up">
				<Timestamp className="sm:whitespace-nowrap" time={user.createdAt} />
			</UserCell>
			<UserActions canDeleteUsers={data.canDeleteUsers} pending={controls.pending} select={controls.select} user={user} viewerId={data.viewerId} />
		</tr>
	);
}

export function UsersTable({ data, ...controls }: RoleControls & { readonly data: UsersList }) {
	if (data.users.length === 0) {
		return <p>No users.</p>;
	}
	return (
		<div className="sm:overflow-x-auto sm:rounded-md sm:border">
			<table className="block w-full text-left text-sm sm:table">
				<caption className="sr-only">App users and roles</caption>
				<thead className="bg-muted hidden sm:table-header-group">
					<UserHeaders canDeleteUsers={data.canDeleteUsers} />
				</thead>
				<tbody className="grid gap-4 sm:table-row-group">
					{data.users.map((user) => (
						<UserRow {...controls} data={data} key={user.id} user={user} />
					))}
				</tbody>
			</table>
		</div>
	);
}

function UserHeaders({ canDeleteUsers }: { readonly canDeleteUsers: boolean }) {
	const labels = canDeleteUsers ? ["Name", "Email", "Role", "Signed up", "Actions"] : ["Name", "Email", "Role", "Signed up"];
	return (
		<tr>
			{labels.map((label) => (
				<th className="p-3 whitespace-nowrap" key={label} scope="col">
					{label}
				</th>
			))}
		</tr>
	);
}
