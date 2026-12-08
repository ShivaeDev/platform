import type { RouterHistory } from "@tanstack/react-router";
import { useState } from "react";
import type { ClientApp } from "#client/app.ts";
import type { SessionUser } from "#client/module.ts";
import { SessionApp } from "#client/SessionApp.ts";
import { auth } from "#test/prerender/auth.ts";
import { Notices } from "#test/session-app/screens.tsx";

export interface SessionAnswer {
	answer: (session: SessionUser | null) => void;
}

// The auth owner has not answered its session check when the page hydrates; the kit answers it through `check`. The build
// prerenders the same notices host, so a page hydrates under it as an app's would.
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
			notices={Notices}
			recheck={() => undefined}
			session={session}
		/>
	);
}
