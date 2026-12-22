import { createMemoryHistory } from "@tanstack/react-router";
import { Effect, Latch, Layer } from "effect";
import { StrictMode } from "react";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { clientApp } from "#client/app.ts";
import { App } from "#test/notes/App.tsx";
import { accountModule } from "#test/notes/accountModule.tsx";
import { browserAuth } from "#test/notes/browserAuth.ts";
import { notesModule } from "#test/notes/module.tsx";
import type { Host } from "#test/notes/openHost.ts";
import type { Person } from "#test/notes/people.ts";
import { screenWork } from "#test/notes/screenWork.ts";
import { tabPersistence } from "#test/notes/tabPersistence.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

export type Visitor = Effect.Success<ReturnType<typeof httpVisitor>>;

interface Tabs {
	readonly host: Host;
	readonly storage: Latch.Latch;
	readonly tell: (line: string) => void;
	readonly visitor: Visitor;
}

const openTab = Effect.fnUntraced(function* ({ host, storage, tell, visitor }: Tabs, path: string) {
	const factory = yield* storyRuntime;
	const runtime = factory(Layer.empty);
	const send = Effect.runPromiseWith(yield* Effect.context());
	const fetch = domFetch(host.url, { fetch: (input, init) => send(visitor.request(input.toString(), init)), location: window.location });
	const auth = browserAuth(fetch, runtime);
	const work = yield* screenWork(
		clientApp([accountModule(auth), notesModule(yield* tabPersistence(storage))], { protocol: visitor.protocol, runtime: factory }),
		host.faults,
	);
	const history = createMemoryHistory({ initialEntries: [path] });
	const view = yield* render(
		<StrictMode>
			<App app={work.app} auth={auth} history={history} runtime={runtime} />
		</StrictMode>,
	);
	const driver = screenDriver({
		act: reactAct,
		activity: work.activity,
		pending: () => {
			const { registry } = view;
			const saving = view.container.querySelector("[aria-busy=true]") !== null && !(host.faults.holds("add") || host.faults.holds("save"));
			return saving || registry.get(auth.session.atom).waiting || registry.get(auth.signIn).waiting || registry.get(auth.signOut).waiting;
		},
		root: view.container,
		sync: work.sync,
		tell,
		transport: fetch.pending,
	});
	// The first page of a run also compiles the app's code, which takes seconds on a busy machine.
	yield* driver.settle({ timeoutMs: 10_000 });
	return { driver, forgetsLeftPages: work.forgetsLeftPages, history, view };
});

type Tab = Effect.Success<ReturnType<typeof openTab>>;

// One browser: its tabs share the cookies and the local storage.
export const openBrowser = Effect.fnUntraced(function* (host: Host, tell: (line: string) => void) {
	const visitor = yield* httpVisitor(host.url);
	const storage = yield* Latch.make(true);
	const tabs: Tab[] = [];
	function tab(): Tab {
		const front = tabs.at(-1);
		if (front === undefined) {
			throw new Error("No page is open in this browser");
		}
		return front;
	}
	const close = Effect.suspend(() => {
		const { view } = tab();
		tabs.pop();
		return view.unmount;
	});
	const open = Effect.fnUntraced(function* (path: string) {
		tabs.push(yield* openTab({ host, storage, tell, visitor }, path));
	});
	return {
		close,
		open,
		reload: Effect.suspend(() => {
			const { href } = tab().history.location;
			return Effect.andThen(close, open(href));
		}),
		showOtherTab: Effect.sync(() => tabs.unshift(...tabs.splice(-1))),
		signIn: (person: Person) => visitor.seedCookies([host.people.signsIn(person)]),
		storage,
		tab,
		tabs,
	};
});

export type Browser = Effect.Success<ReturnType<typeof openBrowser>>;
