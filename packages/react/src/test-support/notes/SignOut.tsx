import { Option } from "effect";
import { useSignOut } from "#client/adapters/useSignOut.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";

function outcome({ cause, pending }: ReturnType<typeof useSignOut>) {
	if (pending) {
		return "Signing out…";
	}
	return Option.isSome(cause) ? "You are still signed in. Try again." : "";
}

export function SignOut({ action }: { readonly action: BrowserAuth["signOut"] }) {
	const signOut = useSignOut(action);
	return (
		<>
			<button aria-disabled={signOut.pending} onClick={() => signOut.dispatch()} type="button">
				Sign out
			</button>
			<output aria-label="Sign-out">{outcome(signOut)}</output>
		</>
	);
}
