import { createMemoryHistory, createRoute } from "@tanstack/react-router";
import { createAuthClient } from "better-auth/client";
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { authSession } from "@shivaedev/client/authSession.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { PersonalTokens } from "@shivaedev/identity/generated/PersonalTokens.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { NoticeHost } from "@shivaedev/react/client/notices.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { connectedAppsPage } from "#client/connectedAppsPage.ts";
import { consentPage } from "#client/consentPage.ts";
import { PersonalTokensPanel } from "#client/PersonalTokensPanel.tsx";
import type { McpHost } from "#test/McpHost.ts";
import type { Member } from "#test/team.ts";

const tokensPage = clientModule({ PersonalTokens }, () => ({
	routes: (root) => [
		createRoute({ component: PersonalTokensPanel, getParentRoute: () => root, path: "/tokens", staticData: { signedIn: true, title: "Tokens" } }),
	],
}));

// The browser of a signed-in person, in an app that has nothing but the pages of this package.
export const openMcpPage = Effect.fnUntraced(function* (host: McpHost, person: Member, address: string, tell: (line: string) => void) {
	const visitor = yield* httpVisitor(host.baseUrl, { headers: { cookie: host.team[person].cookie } });
	const send = Effect.runPromiseWith(yield* Effect.context());
	const fetch = yield* domFetch(host.baseUrl, { fetch: (input, init) => send(visitor.request(input.toString(), init)), location: window.location });
	const client = createAuthClient({ "baseURL": host.baseUrl });
	const session = authSession(readSession((signal) => client.getSession({ fetchOptions: { signal } })));
	const tracked = yield* connectionActivity(
		clientApp([consentPage({ app: "Notes", can: ["read your notes", "add and remove notes"] }), connectedAppsPage({ app: "Notes" }), tokensPage], {
			protocol: visitor.protocol,
			url: "http://localhost/rpc",
		}),
	);
	const history = createMemoryHistory({ initialEntries: [address] });
	const view = yield* render(
		<SessionApp app={tracked.app} auth={{ signOut: Atom.fn<void>()(() => Effect.void) }} history={history} notices={NoticeHost} session={session} />,
	);
	const screen = screenDriver({
		act: reactAct,
		activity: tracked.activity,
		pending: () => view.registry.get(session.atom).waiting,
		root: view.container,
		sync: tracked.sync,
		tell,
		transport: fetch.pending,
	});
	function goes(step: () => void) {
		return Effect.andThen(
			Effect.promise(() => reactAct(async () => step())),
			Effect.suspend(screen.settle),
		);
	}
	return {
		...screen,
		leavesAndReturns: Effect.andThen(
			goes(() => history.push("/connected-apps")),
			goes(() => history.back()),
		),
	};
});
