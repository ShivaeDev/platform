import { Cause, Option, Predicate } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { createElement, useState } from "react";
import type { DirectoryUser, UserListInput } from "@shivaedev/identity/users.ts";
import type { BoundOperation } from "@shivaedev/react/client/boundOperation.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import type { DateDisplay } from "#client/timestampText.ts";
import { UserDeletion } from "#client/UserDeletion.tsx";
import { UsersTable } from "#client/UsersTable.tsx";
import type { ChangeRoleInput } from "#users/ChangeRoleInput.ts";
import type { UsersList } from "#users/List.ts";

export interface UsersViewProps<TRole extends string, R, E> extends DateDisplay {
	readonly changeRole: Atom.AtomResultFn<ChangeRoleInput<TRole>, void, unknown>;
	readonly deleteUser: BoundOperation<{ readonly userId: string }, void, unknown, R, E>;
	readonly list: (input: typeof UserListInput.Type) => Atom.Atom<AsyncResult.AsyncResult<UsersList, unknown>>;
	readonly roleLabels?: Partial<Record<TRole, string>>;
	readonly roles: readonly TRole[];
}

function roleFailure(cause: Cause.Cause<unknown>): string {
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	if (Predicate.isTagged(error, "LastRoleAssigner")) {
		return "The last user who can assign roles cannot be removed. Assign another user permission to change roles first.";
	}
	if (Predicate.isTagged(error, "Forbidden")) {
		return "Permission required to assign roles.";
	}
	return "Could not change the role. Try again.";
}

function deletionFailure(cause: Cause.Cause<unknown>): string {
	const error = Option.getOrUndefined(Cause.findErrorOption(cause));
	if (Predicate.isTagged(error, "LastRoleAssigner")) {
		return "The last user who can assign roles cannot be deleted. Assign another user permission to change roles first.";
	}
	if (Predicate.isTagged(error, "Forbidden")) {
		return "Permission required to delete users.";
	}
	if (Predicate.isTagged(error, "NotFound")) {
		return "This user no longer exists. Refresh users to see the current list.";
	}
	return "Could not delete the user. Try again.";
}

function failure(role: Option.Option<Cause.Cause<unknown>>, deletion: Option.Option<Cause.Cause<unknown>>) {
	const message = Option.orElse(Option.map(deletion, deletionFailure), () => Option.map(role, roleFailure));
	return Option.match(message, { onNone: () => null, onSome: (text) => createElement("p", { role: "alert" }, text) });
}

export function UsersView<TRole extends string, R, E>({
	list,
	changeRole,
	deleteUser,
	roles,
	roleLabels,
	locale,
	timeZone,
}: UsersViewProps<TRole, R, E>) {
	const [cursors, setCursors] = useState<readonly string[]>([]);
	const [selected, select] = useState<typeof DirectoryUser.Type>();
	const cursor = cursors.at(-1);
	const state = useQuery(list({ ...(cursor === undefined ? {} : { cursor }), limit: 20 }));
	const action = useAction(changeRole);
	const deletion = useAction(deleteUser, { onSuccess: () => select(undefined) });
	const pending = action.pending || deletion.pending;
	function go(next: readonly string[]) {
		select(undefined);
		setCursors(next);
	}
	const data = Option.getOrUndefined(state.data);
	return createElement(
		"section",
		{ "aria-label": "App users", className: "space-y-4" },
		createElement(
			"button",
			{ className: "rounded-md border px-3 py-2 disabled:opacity-50", disabled: state.pending, onClick: state.refresh, type: "button" },
			"Refresh users",
		),
		failure(action.cause, deletion.cause),
		createElement(QueryView<UsersList, unknown>, {
			content: (users) =>
				createElement(UsersTable<TRole>, {
					data: users,
					dates: { locale, timeZone },
					dispatch: action.dispatch,
					pending,
					roleLabels,
					roles,
					select,
				}),
			loading: () => createElement("p", { role: "status" }, "Loading users…"),
			query: state,
		}),
		createElement(UserDeletion, { onCancel: () => select(undefined), onConfirm: deletion.dispatch, pending: deletion.pending, selected }),
		data === undefined
			? null
			: createElement(
					"nav",
					{ "aria-label": "User pages", className: "flex gap-4" },
					createElement(
						"button",
						{
							className: "rounded-md border px-3 py-2 disabled:opacity-50",
							disabled: cursors.length === 0 || state.pending,
							onClick: () => go(cursors.slice(0, -1)),
							type: "button",
						},
						"Previous users",
					),
					createElement(
						"button",
						{
							className: "rounded-md border px-3 py-2 disabled:opacity-50",
							disabled: Option.isNone(data.next) || state.pending,
							onClick: () => Option.map(data.next, (next) => go([...cursors, next])),
							type: "button",
						},
						"Next users",
					),
				),
	);
}
