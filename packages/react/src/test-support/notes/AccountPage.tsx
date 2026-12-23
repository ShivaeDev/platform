import { useAtom } from "@effect/atom-react";
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { type ReactNode, useMemo } from "react";
import { useLeaveSession } from "#client/adapters/useSignOut.ts";
import { useSessionRecheck } from "#client/sessionBoundary.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { KeepForever } from "#test/notes/KeepForever.tsx";

export function AccountPage({ auth: { deleteAccount }, children }: { readonly auth: BrowserAuth; readonly children: ReactNode }) {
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
			{children}
			<KeepForever />
			<button aria-busy={result.waiting} onClick={() => handleDelete()} type="button">
				Delete account
			</button>
		</main>
	);
}
