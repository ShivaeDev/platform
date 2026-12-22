import type { RouterHistory } from "@tanstack/react-router";
import type { ClientApp } from "#client/app.ts";
import { HydrateHost, type SessionAnswer } from "#test/prerender/HydrateHost.tsx";
import { RememberedHost } from "#test/prerender/RememberedHost.tsx";
import type { RememberedClient } from "#test/remembered-session/client.ts";

export interface HostState {
	readonly check: SessionAnswer;
	readonly client: RememberedClient;
	remembered: boolean;
}

export function Host({ app, history, state }: { readonly app: ClientApp; readonly history: RouterHistory; readonly state: HostState }) {
	if (state.remembered) {
		return <RememberedHost app={app} client={state.client} history={history} session={state.client.session()} />;
	}
	return <HydrateHost app={app} check={state.check} history={history} />;
}
