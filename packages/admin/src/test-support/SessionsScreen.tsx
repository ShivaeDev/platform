import type * as Atom from "effect/reactivity/Atom";
import { useSignOut } from "@shivaedev/react/client/adapters/useSignOut.ts";
import { SessionsView, type SessionsViewProps } from "#client/SessionsView.ts";

export function SessionsScreen<R, E>({
	signOut,
	...view
}: Omit<SessionsViewProps<R, E>, "onCurrentSessionRevoked"> & { readonly signOut: Atom.AtomResultFn<void, void> }) {
	const leave = useSignOut(signOut);
	return <SessionsView {...view} onCurrentSessionRevoked={leave.dispatch} />;
}
