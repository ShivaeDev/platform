import { createMemoryHistory } from "@tanstack/react-router";
import { Effect, Latch, Layer } from "effect";
import { StrictMode } from "react";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { clientApp } from "#client/app.ts";
import { App } from "#test/notes/App.tsx";
import { accountModule } from "#test/notes/accountModule.tsx";
import type { AppParts } from "#test/notes/appParts.ts";
import { browserAuth } from "#test/notes/browserAuth.ts";
import type { Device } from "#test/notes/devices.ts";
import { notesModule } from "#test/notes/module.tsx";
import type { Host } from "#test/notes/openHost.ts";
import type { Person } from "#test/notes/people.ts";
import { screenWork } from "#test/notes/screenWork.ts";
import { tabPersistence } from "#test/notes/tabPersistence.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

interface Setting {
	readonly host: Host;
	readonly parts: AppParts;
	readonly tell: (line: string) => void;
}

const openTab = Effect.fnUntraced(function* (
	{ fetch, transport, visitor }: Device,
	{ host, parts, tell }: Setting,
	storage: Latch.Latch,
	path: string,
) {
	const factory = yield* storyRuntime;
	const runtime = factory(Layer.empty);
	const auth = browserAuth(fetch, runtime);
	const work = yield* screenWork(
		clientApp([accountModule(auth), notesModule(yield* tabPersistence(storage), parts)], { protocol: visitor.protocol, runtime: factory }),
		host.faults,
	);
	const history = createMemoryHistory({ initialEntries: [path] });
	const view = yield* render(
		<StrictMode>
			<App app={work.app} auth={auth} history={history} parts={parts} runtime={runtime} />
		</StrictMode>,
		parts.onCaughtError === undefined ? undefined : { onCaughtError: parts.onCaughtError },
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
		transport,
	});
	// The first page of a run also compiles the app's code, which takes seconds on a busy machine.
	yield* driver.settle({ timeoutMs: 10_000 });
	return { driver, forgetsLeftPages: work.forgetsLeftPages, history, view };
});

type Tab = Effect.Success<ReturnType<typeof openTab>>;

// One browser: its tabs share the cookies and the local storage.
export const openBrowser = Effect.fnUntraced(function* (setting: Setting, device: Device) {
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
		tabs.push(yield* openTab(device, setting, storage, path));
	});
	return {
		close,
		open,
		reload: Effect.suspend(() => {
			const { href } = tab().history.location;
			return Effect.andThen(close, open(href));
		}),
		showOtherTab: Effect.sync(() => tabs.unshift(...tabs.splice(-1))),
		signIn: (person: Person) => device.visitor.seedCookies([setting.host.people.signsIn(person)]),
		storage,
		tab,
		tabs,
	};
});

export type Browser = Effect.Success<ReturnType<typeof openBrowser>>;
