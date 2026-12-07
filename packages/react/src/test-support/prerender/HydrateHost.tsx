import type { RouterHistory } from "@tanstack/react-router";
import { useState } from "react";
import type { ClientApp } from "#client/app.ts";
import type { SessionUser } from "#client/module.ts";
import { SessionApp } from "#client/SessionApp.ts";
import { auth } from "#test/prerender/auth.ts";

export interface SessionAnswer {
	answer: (session: SessionUser | null) => void;
}

// The auth owner has not answered its session check when the page hydrates; the kit answers it through `check`.
export function HydrateHost({ app, check, history }: { readonly app: ClientApp; readonly check: SessionAnswer; readonly history: RouterHistory }) {
	const [session, setSession] = useState<SessionUser | null | undefined>(undefined);
	check.answer = setSession;
	return (
		<SessionApp
			app={app}
			auth={auth}
			checking={<p role="status">Checking your session</p>}
			history={history}
			home={() => <h1>Your tallies</h1>}
			recheck={() => undefined}
			session={session}
		/>
	);
}
