import { useRouteContext } from "@tanstack/react-router";
import { Option } from "effect";
import { useState } from "react";
import type { SessionList, SessionListInput, SignedInSession } from "@shivaedev/identity/signedInSessions.ts";
import { useSignOut } from "@shivaedev/react/client/adapters/useSignOut.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { type ResultState, useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import type { SessionRouteContext } from "@shivaedev/react/client/sessionRoot.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { ActionOutcome } from "#client/ActionOutcome.ts";
import { AdminButton } from "#client/AdminButton.ts";
import { Confirmation } from "#client/Confirmation.tsx";
import { Pager, type PagerProps } from "#client/Pager.ts";
import { SessionListView } from "#client/SessionListView.tsx";
import { SessionsPage } from "#sessions/Page.ts";

type Cursor = NonNullable<typeof SessionListInput.Type.cursor>;

export function SessionsView() {
	const client = useClient(SessionsPage.contract);
	const { session }: SessionRouteContext = useRouteContext({ strict: false });
	const currentSessionId = session()?.session?.id;
	const signOut = useSignOut();
	const [cursors, setCursors] = useState<readonly Cursor[]>([]);
	const [selected, select] = useState<typeof SignedInSession.Type>();
	const cursor = cursors.at(-1);
	const list = useQuery(client.list.query({ ...(cursor === undefined ? {} : { cursor }), limit: 20 }));
	const revoke = useAction(client.revoke, {
		onSuccess: (_, { id }) => {
			select(undefined);
			if (id === currentSessionId) {
				signOut.dispatch();
			}
		},
	});
	function go(next: readonly Cursor[]) {
		select(undefined);
		setCursors(next);
	}
	return (
		<section aria-label="Signed-in sessions" className="min-w-0 space-y-4">
			<AdminButton disabled={list.pending || revoke.pending} onClick={list.refresh}>
				Refresh sessions
			</AdminButton>
			<QueryView
				content={({ sessions }) => (
					<SessionListView currentSessionId={currentSessionId} pending={revoke.pending} select={select} sessions={sessions} />
				)}
				loading={() => <p role="status">Loading sessions…</p>}
				query={list}
			/>
			<ActionOutcome action={revoke} failed="Could not revoke the session. Refresh and try again." />
			<Confirmation
				confirm={revoke.pending ? "Revoking…" : "Confirm revoke"}
				label="Confirm session revocation"
				onCancel={() => select(undefined)}
				onConfirm={({ id }) => revoke.dispatch({ id })}
				pending={revoke.pending}
				question={({ id, user }) => `End the session for ${user.email}?${id === currentSessionId ? " This signs you out." : ""}`}
				selected={selected}
			/>
			<SessionPages change={go} cursors={cursors} list={list} pending={list.pending || revoke.pending} />
		</section>
	);
}

function SessionPages({ list, ...paging }: Omit<PagerProps<Cursor>, "next"> & { readonly list: ResultState<SessionList, unknown> }) {
	if (Option.isNone(list.data)) {
		return null;
	}
	return (
		<nav aria-label="Session pages" className="mt-4 flex flex-wrap gap-3">
			<Pager {...paging} next={list.data.value.next} nextLabel="Next sessions" previousLabel="Previous sessions" />
		</nav>
	);
}
