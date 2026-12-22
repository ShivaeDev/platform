import { useAtom } from "@effect/atom-react";
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useMemo } from "react";
import { useLeaveSession } from "#client/adapters/useSignOut.ts";
import { useSessionRecheck } from "#client/sessionBoundary.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";

export function AccountPage({ auth: { deleteAccount } }: { readonly auth: BrowserAuth }) {
	const recheck = useSessionRecheck();
	const leaving = useLeaveSession();
	const deletion = useMemo(
		() => Atom.fn<void>()(() => Effect.andThen(leaving(deleteAccount, { notice: { message: "Your account is gone." } }), Effect.sync(recheck))),
		[deleteAccount, leaving, recheck],
	);
	const [result, handleDelete] = useAtom(deletion);
	return (
		<main>
			<h1>Your account</h1>
			<button aria-busy={result.waiting} onClick={() => handleDelete()} type="button">
				Delete account
			</button>
		</main>
	);
}
