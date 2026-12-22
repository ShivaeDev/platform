import type { RouterHistory } from "@tanstack/react-router";
import { type Layer, Option } from "effect";
import type { QueryStorageProvider } from "@shivaedev/contract/QueryStorage.ts";
import { useBrowserErrors } from "#client/adapters/useBrowserErrors.ts";
import type { ClientApp } from "#client/app.ts";
import { useQuery } from "#client/resultState.ts";
import { SessionApp } from "#client/SessionApp.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";

interface AppProps {
	readonly app: ClientApp;
	readonly auth: BrowserAuth;
	readonly history: RouterHistory;
	readonly persist: Layer.Layer<QueryStorageProvider> | undefined;
	readonly routes: SessionRouting;
}

export function App({ app, auth, history, persist, routes }: AppProps) {
	useBrowserErrors();
	const session = useQuery(auth.session.atom);
	if (Option.isSome(session.cause)) {
		return <p role="alert">We cannot check who you are right now.</p>;
	}
	return (
		<SessionApp
			{...routes}
			app={app}
			auth={auth}
			checking={<p role="status">Checking your session…</p>}
			history={history}
			persist={persist}
			recheck={auth.session.refresh}
			session={Option.getOrUndefined(session.data)}
		/>
	);
}
