import { useAtomInitialValues } from "@effect/atom-react";
import type { RouterHistory } from "@tanstack/react-router";
import type { Layer } from "effect";
import type { ClientApp } from "#client/app.ts";
import { deviceStorage } from "#client/deviceStorage.ts";
import { SessionApp } from "#client/SessionApp.ts";
import type { SessionRouting } from "#client/sessionRouter.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";

declare module "#client/module.ts" {
	interface Register {
		readonly auth: BrowserAuth;
	}
}

interface AppProps {
	readonly app: ClientApp;
	readonly auth: BrowserAuth;
	readonly history: RouterHistory;
	readonly routes: SessionRouting;
	readonly storage: Layer.Layer<never>;
}

export function App({ app, auth, history, routes, storage }: AppProps) {
	useAtomInitialValues([[deviceStorage, storage]]);
	return (
		<SessionApp {...routes} app={app} auth={auth} checking={<p role="status">Checking your session…</p>} history={history} session={auth.session} />
	);
}
