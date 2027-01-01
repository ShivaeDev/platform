import { Link } from "@tanstack/react-router";
import { Option } from "effect";
import { AdminCell, AdminRow, AdminTable } from "#client/AdminTable.tsx";
import { amountText } from "#client/amountText.ts";
import { EmptyState } from "#client/EmptyState.ts";
import { Timestamp } from "#client/Timestamp.ts";
import { useRoleName } from "#client/useRoleName.ts";
import type { ListedPerson, UsersList } from "#users/List.ts";

export function UsersTable({ data: { showsUsage, users } }: { readonly data: UsersList }) {
	if (users.length === 0) {
		return <EmptyState title="No people yet.">Whoever signs up shows up here.</EmptyState>;
	}
	const headings = ["Person", "Role", "Joined"];
	return (
		<AdminTable caption="Everybody with an account" headings={showsUsage ? [...headings, "Last active", "Active days", "Uses in 30 days"] : headings}>
			{users.map((user) => (
				<UserRow key={user.id} showsUsage={showsUsage} user={user} />
			))}
		</AdminTable>
	);
}

function UserRow({ showsUsage, user }: { readonly showsUsage: boolean; readonly user: ListedPerson }) {
	const roleName = useRoleName();
	return (
		<AdminRow>
			<AdminCell label="Person">
				<Link className="font-medium underline-offset-4 hover:underline" params={{ userId: user.id }} to="/admin/users/$userId">
					{user.name}
				</Link>
				<span className="text-muted-foreground block">{user.email}</span>
				<Username username={user.username} />
			</AdminCell>
			<AdminCell label="Role">{roleName(user.role)}</AdminCell>
			<AdminCell label="Joined">
				<Timestamp className="sm:whitespace-nowrap" time={user.createdAt} />
			</AdminCell>
			<UsageCells shown={showsUsage} usage={user.usage} />
		</AdminRow>
	);
}

function UsageCells({ shown, usage }: { readonly shown: boolean; readonly usage: ListedPerson["usage"] }) {
	if (!shown) {
		return null;
	}
	return (
		<>
			<AdminCell label="Last active">
				{Option.match(usage, {
					onNone: () => "No activity lately",
					onSome: ({ lastActiveAt }) => <Timestamp className="sm:whitespace-nowrap" time={lastActiveAt} />,
				})}
			</AdminCell>
			<AdminCell label="Active days">{Option.match(usage, { onNone: () => 0, onSome: ({ activeDays }) => activeDays })}</AdminCell>
			<AdminCell label="Uses">{Option.match(usage, { onNone: () => 0, onSome: ({ uses }) => amountText(uses) })}</AdminCell>
		</>
	);
}

export function Username({ username }: { readonly username: string | undefined }) {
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
