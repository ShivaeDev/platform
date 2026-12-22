import { Cause, Option, Predicate } from "effect";
import { createElement, useState } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { DirectoryUser } from "@shivaedev/identity/users.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { UserDeletion } from "#client/UserDeletion.tsx";
import { UsersTable } from "#client/UsersTable.tsx";
import type { ChangeRoleInput } from "#users/ChangeRoleInput.ts";
import type { UsersList } from "#users/List.ts";
import type { UsersPage } from "#users/Page.ts";

export interface UsersViewProps {
	readonly api: ContractClient<typeof UsersPage.contract>;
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

function failure(message: Option.Option<string>) {
	return Option.match(message, { onNone: () => null, onSome: (text) => createElement("p", { role: "alert" }, text) });
}

export function UsersView({ api }: UsersViewProps) {
	const [cursors, setCursors] = useState<readonly string[]>([]);
	const [selected, select] = useState<typeof DirectoryUser.Type>();
	const [latest, setLatest] = useState<"deletion" | "role">("role");
	const cursor = cursors.at(-1);
	const state = useQuery(api.list.query({ ...(cursor === undefined ? {} : { cursor }), limit: 20 }));
	const action = useAction(api.changeRole, { silent: true });
	const deletion = useAction(api.delete, { onSuccess: () => select(undefined), silent: true });
	const pending = action.pending || deletion.pending;
	function changesRole(input: ChangeRoleInput) {
		setLatest("role");
		action.dispatch(input);
	}
	function deletes(input: { readonly userId: string }) {
		setLatest("deletion");
		deletion.dispatch(input);
	}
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
		failure(latest === "role" ? Option.map(action.cause, roleFailure) : Option.map(deletion.cause, deletionFailure)),
		createElement(QueryView<UsersList, unknown>, {
			content: (users) =>
				createElement(UsersTable, {
					data: users,
					dispatch: changesRole,
					pending,
					select,
				}),
			loading: () => createElement("p", { role: "status" }, "Loading users…"),
			query: state,
		}),
		createElement(UserDeletion, { onCancel: () => select(undefined), onConfirm: deletes, pending: deletion.pending, selected }),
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
