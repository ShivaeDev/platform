import { createMemoryHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import type { AppAccess } from "#AppAccess.ts";
import { App } from "#client/App.tsx";
import { makeAuth } from "#client/adapters/auth.ts";
import { appModules } from "#client/modules.ts";
import { type RunningHost, startHost } from "#test-support/host.ts";
import { signedInVisitor } from "#test-support/signedInVisitor.ts";

export const openApp = Effect.fn("AppStory.openApp")(function* ({
	host: { baseUrl },
	route,
	visitor,
}: {
	readonly host: RunningHost;
	readonly route: string;
	readonly visitor: Effect.Success<ReturnType<typeof httpVisitor>>;
}) {
	const send = Effect.runPromiseWith(yield* Effect.context());
	const fetch = domFetch(baseUrl, {
		fetch: (input, init) => send(visitor.request(input.toString(), init)),
		location: window.location,
	});
	const auth = makeAuth({ fetchOptions: { customFetchImpl: fetch } });
	const { activity, app, sync } = yield* connectionActivity(clientApp(appModules, { protocol: visitor.protocol }));
	const history = createMemoryHistory({ initialEntries: [route] });
	const view = yield* render(<App app={app} auth={auth} history={history} />);
	function pending() {
		const session = view.registry.get(auth.session.atom);
		// A failed session check waits for its next retry, which a clock that stands still never reaches.
		return (
			(session.waiting && session._tag !== "Failure")
			|| view.registry.get(auth.actions.submit).waiting
			|| view.registry.get(auth.actions.signOut).waiting
			|| view.registry.get(auth.actions.resetPassword).waiting
		);
	}
	return {
		activity,
		history,
		pending,
		shows: () => ({ route: history.location.pathname, ...pageState(view.container) }),
		sync,
		transport: fetch.pending,
		view,
	};
});

export type AppScreen = Effect.Success<ReturnType<typeof openApp>>;

export const appScreen = Effect.fn("AppStory.appScreen")(function* ({
	account,
	route,
}: {
	readonly account: { readonly name: string; readonly role?: typeof AppAccess.Role.Type };
	readonly route: string;
}) {
	const host = yield* startHost();
	const visitor = yield* signedInVisitor(host, account.name, account.role);
	return { ...(yield* openApp({ host, route, visitor })), host, visitor };
});
