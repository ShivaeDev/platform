import type { RouterHistory } from "@tanstack/react-router";
import type { Layer } from "effect";
import type { QueryStorageProvider } from "@shivaedev/contract/QueryStorage.ts";
import { useBrowserErrors } from "#client/adapters/useBrowserErrors.ts";
import type { ClientApp } from "#client/app.ts";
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
	return (
		<SessionApp
			{...routes}
			app={app}
			auth={auth}
			checking={<p role="status">Checking your session…</p>}
			history={history}
			persist={persist}
			session={auth.session}
		/>
	);
}
