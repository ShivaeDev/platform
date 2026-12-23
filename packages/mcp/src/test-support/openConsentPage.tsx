import { createMemoryHistory } from "@tanstack/react-router";
import { createAuthClient } from "better-auth/client";
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { vi } from "vitest";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { authSession } from "@shivaedev/react/client/authSession.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { consentPage } from "#client/consentPage.ts";
import type { McpHost } from "#test/McpHost.ts";
import type { Member } from "#test/team.ts";

// The browser of a signed-in person, in an app that has nothing but the consent page.
export const openConsentPage = Effect.fnUntraced(function* (host: McpHost, person: Member, address: string, tell: (line: string) => void) {
	// A visitor sends through the fetch that it finds, which must not be that of a page opened before.
	vi.unstubAllGlobals();
	const visitor = yield* httpVisitor(host.baseUrl, { headers: { cookie: host.team[person].cookie } });
	const send = Effect.runPromiseWith(yield* Effect.context());
	const fetch = domFetch(host.baseUrl, { fetch: (input, init) => send(visitor.request(input.toString(), init)), location: window.location });
	vi.stubGlobal("fetch", fetch);
	yield* Effect.addFinalizer(() => Effect.sync(() => vi.unstubAllGlobals()));
	const client = createAuthClient({ "baseURL": host.baseUrl });
	const session = authSession(readSession((signal) => client.getSession({ fetchOptions: { signal } })));
	const view = yield* render(
		<SessionApp
			app={clientApp([consentPage({ app: "Notes" })], { url: "memory://consent" })}
			auth={{ signOut: Atom.fn<void>()(() => Effect.void) }}
			history={createMemoryHistory({ initialEntries: [address] })}
			session={session}
		/>,
	);
	return screenDriver({
		act: reactAct,
		pending: () => view.registry.get(session.atom).waiting,
		root: view.container,
		tell,
		transport: fetch.pending,
	});
});
