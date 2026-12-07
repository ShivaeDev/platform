import type { DirectoryUser } from "@shivaedev/identity/users.ts";
import { Timestamp } from "#client/Timestamp.tsx";
import type { DateDisplay } from "#client/timestampText.ts";
import { UserActions } from "#client/UserActions.tsx";
import { UserCell } from "#client/UserCell.tsx";
import type { ChangeRoleInput } from "#users/ChangeRoleInput.ts";
import type { UsersList } from "#users/List.ts";

interface RoleControls<TRole extends string> {
	readonly dates: DateDisplay;
	readonly dispatch: (input: ChangeRoleInput<TRole>) => void;
	readonly pending: boolean;
	readonly roleLabels?: Partial<Record<TRole, string>> | undefined;
	readonly roles: readonly TRole[];
	readonly select: (user: typeof DirectoryUser.Type) => void;
}

function roleLabel<TRole extends string>(roles: readonly TRole[], labels: Partial<Record<TRole, string>> | undefined, role: string) {
	const known = roles.find((candidate) => candidate === role);
	return (known === undefined ? undefined : labels?.[known]) ?? role;
}

function UserRole<TRole extends string>({
	user,
	canChangeRoles,
	roles,
	roleLabels,
	pending,
	dispatch,
}: Omit<RoleControls<TRole>, "dates" | "select"> & {
	readonly user: typeof DirectoryUser.Type;
	readonly canChangeRoles: boolean;
}) {
	if (!canChangeRoles) {
		return roleLabel(roles, roleLabels, user.role);
	}
	return (
		<select
			aria-label={`Role for ${user.email}`}
			className="bg-background max-w-full min-w-0 rounded-md border p-2 sm:max-w-none"
			disabled={pending}
			onChange={(event) => {
				const role = roles.find((candidate) => candidate === event.target.value);
				if (role !== undefined) {
					dispatch({ role, userId: user.id });
				}
			}}
			value={user.role}
		>
			{roles.map((role) => (
				<option key={role} value={role}>
					{roleLabel(roles, roleLabels, role)}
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

function UserRow<TRole extends string>({
	user,
	data,
	dates,
	...controls
}: RoleControls<TRole> & { readonly user: typeof DirectoryUser.Type; readonly data: UsersList }) {
	return (
		<tr className="block min-w-0 rounded-md border sm:table-row sm:rounded-none sm:border-0 sm:border-b">
			<UserCell label="Name">
				<span>{user.name}</span>
				<Username username={user.username} />
			</UserCell>
			<UserCell label="Email">{user.email}</UserCell>
			<UserCell label="Role">
				<UserRole {...controls} canChangeRoles={data.canChangeRoles} user={user} />
			</UserCell>
			<UserCell label="Signed up">
				<Timestamp className="sm:whitespace-nowrap" dates={dates} time={user.createdAt} />
			</UserCell>
			<UserActions canDeleteUsers={data.canDeleteUsers} pending={controls.pending} select={controls.select} user={user} viewerId={data.viewerId} />
		</tr>
	);
}
function UserRows<TRole extends string>({ data, ...controls }: RoleControls<TRole> & { readonly data: UsersList }) {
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
export function UsersTable<TRole extends string>({ data, ...controls }: RoleControls<TRole> & { readonly data: UsersList }) {
	const permission = !data.canChangeRoles && <p>Permission to assign roles is required to change roles.</p>;
	const users = data.users.length === 0 ? <p>No users.</p> : <UserRows {...controls} data={data} />;
	return (
		<div className="space-y-4">
			{permission}
			{users}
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
