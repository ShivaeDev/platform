import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { createMemoryHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import type { RootOptions } from "react-dom/client";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import type { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { seedCookies } from "@shivaedev/test-story/server/adapters/seedCookies.ts";
import { browserReads } from "@shivaedev/test-story/server/browserReads.ts";
import { App } from "#client/App.tsx";
import { modules } from "#generated/client/modules.ts";
import type { AppAuth } from "#server/AppAuth.ts";
import { createCookieHost } from "#test-support/createCookieHost.ts";
import type { RunningHost } from "#test-support/host.ts";
import { acquireScreen, type ScreenSurface } from "#test-support/screenState.ts";

export type MintedAccount = Effect.Success<ReturnType<typeof mintUser<typeof AppAuth>>>;

// The kit seeds every account and row before the app renders, so no app update lands outside React's act.
export const appScreen = Effect.fn("AppStory.appScreen")(function* (options: {
	readonly account: MintedAccount;
	readonly route: string;
	readonly host: RunningHost;
	readonly renderOptions?: RootOptions;
}) {
	const host = yield* createCookieHost(options.host);
	const { account } = options;
	yield* seedCookies(account.cookies);
	const url = `${host.baseUrl}/rpc`;
	const observed = yield* browserReads({
		contracts: modules.flatMap((module) => Object.values(module.contracts)),
		headers: { cookie: account.headers.get("cookie") ?? "", origin: host.origin },
		url,
		webSocketConstructor: layerWebSocketConstructor,
	});
	const watched = yield* connectionActivity(clientApp(modules, { protocol: observed.protocol, url }));
	const app = watched.app;
	const surface = { activity: watched.activity, transport: host.fetch.pending, view: undefined } satisfies ScreenSurface;
	const view = yield* acquireScreen(surface, options.renderOptions);
	const history = createMemoryHistory({ initialEntries: [options.route] });
	function pending() {
		return (
			host.sessionPending(view.registry)
			|| view.registry.get(host.auth.actions.submit).waiting
			|| view.registry.get(host.auth.actions.signOut).waiting
			|| view.container.querySelector('[role="status"]') !== null
		);
	}
	yield* view.render(<App app={app} auth={host.auth} history={history} />);
	return { ...host, ...surface, account, history, observed, pending, view };
});
