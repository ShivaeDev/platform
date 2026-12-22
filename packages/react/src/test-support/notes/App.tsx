import type { RouterHistory } from "@tanstack/react-router";
import { Option } from "effect";
import { type ReactNode, useState } from "react";
import type { ClientApp } from "#client/app.ts";
import type { SessionRuntime } from "#client/authSession.ts";
import { NoticeHost } from "#client/notices.ts";
import { useQuery } from "#client/resultState.ts";
import { SessionApp } from "#client/SessionApp.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { Shell } from "#test/notes/Shell.tsx";

function NotFound() {
	return <h1>There is no page here</h1>;
}

function routing({ signOut }: BrowserAuth, runtime: SessionRuntime) {
	return {
		notFound: NotFound,
		notices: ({ children }: { readonly children: ReactNode }) => <NoticeHost runtime={runtime}>{children}</NoticeHost>,
		shell: ({ children }: { readonly children: ReactNode }) => <Shell signOut={signOut}>{children}</Shell>,
	};
}

interface AppProps {
	readonly app: ClientApp;
	readonly auth: BrowserAuth;
	readonly history: RouterHistory;
	readonly runtime: SessionRuntime;
}

export function App({ app, auth, history, runtime }: AppProps) {
	const [routes] = useState(() => routing(auth, runtime));
	const session = useQuery(auth.session.atom);
	return (
		<SessionApp
			{...routes}
			app={app}
			auth={auth}
			checking={<p role="status">Checking your session…</p>}
			history={history}
			recheck={auth.session.refresh}
			session={Option.getOrUndefined(session.data)}
		/>
	);
}
