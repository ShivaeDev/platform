import type { RouterHistory } from "@tanstack/react-router";
import type { Effect } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import { useState } from "react";
import type { ClientApp } from "#client/app.ts";
import type { SessionUser } from "#client/module.ts";
import { SessionApp } from "#client/SessionApp.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import { AccountDeletionRequestContext } from "#test/session-app/AccountDeletionRequestContext.ts";
import { Home, Shell } from "#test/session-app/screens.tsx";

// The auth owner answers each session check with the session it finds, which a sign-in has just created, a sign-out has just ended, or which is still none.
export function Host({
	answer,
	answers,
	app,
	checks,
	deleteAccount,
	history,
	initial,
	countCheck,
	home,
	routing,
	signOut,
}: {
	readonly answer: () => SessionUser | null;
	readonly answers?: ((give: () => void) => void) | undefined;
	readonly app: ClientApp;
	readonly checks: (check: () => void) => void;
	readonly deleteAccount: Effect.Effect<void, string>;
	readonly history: RouterHistory | undefined;
	readonly initial: SessionUser | null;
	readonly countCheck: () => void;
	readonly home: boolean;
	readonly routing: SessionRouting;
	readonly signOut: Atom.AtomResultFn<void, void>;
}) {
	const [session, setSession] = useState(initial);
	const [appHome] = useState(() => () => <Home signOut={signOut} />);
	function handleCheck() {
		countCheck();
		if (answers === undefined) {
			setSession(answer());
		} else {
			answers(() => setSession(answer()));
		}
	}
	checks(handleCheck);
	return (
		<AccountDeletionRequestContext value={deleteAccount}>
			<SessionApp
				{...routing}
				app={app}
				auth={{ signOut }}
				forbidden={<h1>Refused</h1>}
				history={history}
				{...(home ? { home: appHome } : {})}
				recheck={handleCheck}
				session={session}
				shell={Shell}
			/>
		</AccountDeletionRequestContext>
	);
}
