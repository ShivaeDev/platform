import { Option } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { createElement, useState } from "react";
import type { SessionList, SessionListInput, SignedInSession } from "@shivaedev/identity/signedInSessions.ts";
import type { BoundOperation } from "@shivaedev/react/client/boundOperation.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { AdminButton } from "#client/AdminButton.tsx";
import { Confirmation } from "#client/Confirmation.tsx";
import { Pager } from "#client/Pager.tsx";
import { SessionListView } from "#client/SessionListView.tsx";

type Cursor = NonNullable<typeof SessionListInput.Type.cursor>;

export interface SessionsViewProps<R, E> {
	readonly currentSessionId: string | undefined;
	readonly list: (input: typeof SessionListInput.Type) => Atom.Atom<AsyncResult.AsyncResult<SessionList, unknown>>;
	readonly onCurrentSessionRevoked: () => void;
	readonly revoke: BoundOperation<{ readonly id: string }, void, unknown, R, E>;
}

export function SessionsView<R, E>({ currentSessionId, list, onCurrentSessionRevoked, revoke }: SessionsViewProps<R, E>) {
	const [cursors, setCursors] = useState<readonly Cursor[]>([]);
	const [selected, select] = useState<typeof SignedInSession.Type>();
	const cursor = cursors.at(-1);
	const state = useQuery(list({ ...(cursor === undefined ? {} : { cursor }), limit: 20 }));
	const action = useAction(revoke, {
		onSuccess: (_, { id }) => {
			select(undefined);
			if (id === currentSessionId) {
				onCurrentSessionRevoked();
			}
		},
	});
	function go(next: readonly Cursor[]) {
		select(undefined);
		setCursors(next);
	}
	const data = Option.getOrUndefined(state.data);
	return createElement(
		"section",
		{ "aria-label": "Signed-in sessions", className: "min-w-0 space-y-4" },
		createElement(AdminButton, { disabled: state.pending || action.pending, onClick: state.refresh }, "Refresh sessions"),
		createElement(QueryView<SessionList, unknown>, {
			content: (page) =>
				createElement(SessionListView, {
					currentSessionId,
					pending: action.pending,
					select,
					sessions: page.sessions,
				}),
			loading: () => createElement("p", { role: "status" }, "Loading sessions…"),
			query: state,
		}),
		Option.isSome(action.cause)
			? createElement("p", { className: "text-destructive text-sm", role: "alert" }, "Could not revoke the session. Refresh and try again.")
			: null,
		createElement(Confirmation<typeof SignedInSession.Type>, {
			confirm: action.pending ? "Revoking…" : "Confirm revoke",
			label: "Confirm session revocation",
			onCancel: () => select(undefined),
			onConfirm: ({ id }) => action.dispatch({ id }),
			pending: action.pending,
			question: ({ id, user }) => `End the session for ${user.email}?${id === currentSessionId ? " This signs you out." : ""}`,
			selected,
		}),
		data === undefined
			? null
			: createElement(
					"nav",
					{ "aria-label": "Session pages", className: "mt-4 flex flex-wrap gap-3" },
					createElement(Pager<Cursor>, {
						change: go,
						cursors,
						next: data.next,
						nextLabel: "Next sessions",
						pending: state.pending || action.pending,
						previousLabel: "Previous sessions",
					}),
				),
	);
}
