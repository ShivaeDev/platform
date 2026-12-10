import { createMemoryHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import type { RootOptions } from "react-dom/client";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { seedCookies } from "@shivaedev/test-story/server/adapters/seedCookies.ts";
import { browserReads } from "@shivaedev/test-story/server/browserReads.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import type { AppAccess } from "#AppAccess.ts";
import { App } from "#client/App.tsx";
import { appModules as modules } from "#client/modules.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { createCookieHost } from "#test-support/createCookieHost.ts";
import type { RunningHost } from "#test-support/host.ts";
import { acquireScreen, type ScreenSurface } from "#test-support/screenState.ts";

export const appScreen = Effect.fn("AppStory.appScreen")(function* (options: {
	readonly account: { readonly name: string; readonly role?: typeof AppAccess.Role.Type };
	readonly route: string;
	readonly host?: RunningHost;
	readonly renderOptions?: RootOptions;
}) {
	const host = yield* createCookieHost(options.host);
	const account = yield* mintUser(AppAuth, host, options.account.name, { role: options.account.role });
	yield* seedCookies(account.cookies);
	const visitor = yield* httpVisitor(host.baseUrl, { baseUrl: host.origin });
	yield* visitor.seedCookies(account.cookies);
	const url = `${host.baseUrl}/rpc`;
	const observed = yield* browserReads({ contracts: modules.flatMap((module) => Object.values(module.contracts)), protocol: visitor.protocol });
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
