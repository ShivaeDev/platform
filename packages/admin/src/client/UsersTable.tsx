import { useContext } from "react";
import type { DirectoryUser } from "@shivaedev/identity/users.ts";
import { AdminSelect } from "#client/AdminSelect.tsx";
import { AdminCell, AdminRow, AdminTable } from "#client/AdminTable.tsx";
import { EmptyState } from "#client/EmptyState.tsx";
import { RoleNamesContext } from "#client/RoleNamesContext.ts";
import { Timestamp } from "#client/Timestamp.tsx";
import { UserActions } from "#client/UserActions.tsx";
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
		<AdminSelect
			aria-label={`Role for ${user.email}`}
			disabled={pending}
			onChange={(event) => dispatch({ role: event.target.value, userId: user.id })}
			value={user.role}
		>
			{roles.map((role) => (
				<option key={role} value={role}>
					{nameOf(role)}
				</option>
			))}
		</AdminSelect>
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
		<AdminRow>
			<AdminCell label="Name">
				<span className="font-medium">{user.name}</span>
				<Username username={user.username} />
			</AdminCell>
			<AdminCell label="Email">{user.email}</AdminCell>
			<AdminCell label="Role">
				<UserRole {...controls} canChangeRoles={data.canChangeRoles} roles={data.roles} user={user} />
			</AdminCell>
			<AdminCell label="Signed up">
				<Timestamp className="sm:whitespace-nowrap" time={user.createdAt} />
			</AdminCell>
			<UserActions canDeleteUsers={data.canDeleteUsers} pending={controls.pending} select={controls.select} user={user} viewerId={data.viewerId} />
		</AdminRow>
	);
}

export function UsersTable({ data, ...controls }: RoleControls & { readonly data: UsersList }) {
	if (data.users.length === 0) {
		return <EmptyState title="No users.">Whoever signs up shows up here.</EmptyState>;
	}
	const headings = ["Name", "Email", "Role", "Signed up"];
	return (
		<AdminTable caption="App users and roles" headings={data.canDeleteUsers ? [...headings, "Actions"] : headings}>
			{data.users.map((user) => (
				<UserRow {...controls} data={data} key={user.id} user={user} />
			))}
		</AdminTable>
	);
}
