import { createMemoryHistory } from "@tanstack/react-router";
import { Effect, Latch, Layer, Option, Stream, SubscriptionRef } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { RpcClient } from "effect/rpc";
import { StrictMode } from "react";
import type { ConnectionStatus } from "@shivaedev/contract/clientActivity.ts";
import { memoryQueryStorage } from "@shivaedev/test-kits/contract/memoryQueryStorage.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { ScreenClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { clientApp } from "#client/app.ts";
import { App } from "#test/notes/App.tsx";
import { accountModule } from "#test/notes/accountModule.tsx";
import type { AppParts } from "#test/notes/appParts.ts";
import { browserAuth, remembered } from "#test/notes/browserAuth.ts";
import type { Device } from "#test/notes/devices.ts";
import { notesModule } from "#test/notes/module.tsx";
import type { Host } from "#test/notes/openHost.ts";
import type { Person } from "#test/notes/people.ts";
import { screenWork } from "#test/notes/screenWork.ts";
import { tabPersistence } from "#test/notes/tabPersistence.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

interface Setting {
	readonly clock: ScreenClock;
	readonly host: Host;
	readonly parts: AppParts;
	readonly tell: (line: string) => void;
}

interface BrowserState {
	readonly connection: { lost: boolean };
	readonly kept: ReturnType<typeof memoryQueryStorage>;
	readonly storage: Latch.Latch;
}

const openTab = Effect.fnUntraced(function* (
	{ fetch, transport, visitor }: Device,
	{ clock, host, parts, tell }: Setting,
	{ connection, kept, storage }: BrowserState,
	path: string,
) {
	const factory = yield* storyRuntime;
	const connected = yield* SubscriptionRef.make(false);
	factory.addGlobalLayer(
		Layer.succeed(RpcClient.ConnectionHooks, {
			onConnect: SubscriptionRef.set(connected, true),
			onDisconnect: SubscriptionRef.set(connected, false),
		}),
	);
	const runtime = factory(Layer.empty);
	const auth = yield* browserAuth(fetch, runtime, parts);
	const work = yield* screenWork(
		clientApp([accountModule(auth), notesModule(yield* tabPersistence(storage), parts)], { protocol: visitor.protocol, runtime: factory }),
		host.faults,
	);
	const history = createMemoryHistory({ initialEntries: [path] });
	const view = yield* render(
		<StrictMode>
			<App
				app={work.app}
				auth={auth}
				connection={work.connection}
				history={history}
				parts={parts}
				persist={parts.own.has("stored notes") ? kept.layer : undefined}
				runtime={runtime}
			/>
		</StrictMode>,
		parts.onCaughtError === undefined ? undefined : { onCaughtError: parts.onCaughtError },
	);
	const driver = screenDriver({
		act: reactAct,
		activity: work.activity,
		pending: () => {
			const { registry } = view;
			const { holds, isDown, isHolding } = host.faults;
			const session = registry.get(auth.session.atom);
			const checks = !isHolding("session") && (AsyncResult.isInitial(session) || !isDown("session"));
			const recalls = parts.own.has("remembered session") && remembered() !== null && Option.isNone(AsyncResult.value(session));
			return (
				!connection.lost
				&& Effect.runSync(work.connectionStatus) === "live"
				&& (recalls
					|| (view.container.querySelector("[aria-busy=true]") !== null && !(holds("add") || holds("save") || isHolding("delete-account")))
					|| (checks && (session.waiting || registry.get(auth.signIn).waiting))
					|| (!isHolding("sign-out") && registry.get(auth.signOut).waiting))
			);
		},
		root: view.container,
		sync: work.sync,
		tell,
		transport,
	});
	// The first page of a run also compiles the app's code, which takes seconds on a busy machine.
	yield* driver.settle({ timeoutMs: 10_000 });
	// The client says that it reconnects only once it has done so for a while, so the clock moves on, but not before the socket has gone or come.
	function becomes(status: ConnectionStatus) {
		const page = { act: reactAct, root: view.container, tell };
		const socket = screenDriver({ ...page, pending: Stream.map(SubscriptionRef.changes(connected), (up) => up !== (status === "live")) });
		const client = screenDriver({ ...page, clock, pending: work.isNot(status) });
		return Effect.andThen(Effect.andThen(socket.settle(), client.settle()), Effect.suspend(driver.settle));
	}
	return { becomes, driver, forgetsLeftPages: work.forgetsLeftPages, history, view };
});

// A browser hides a page before it goes, which is a page's last chance to keep something.
function hidesPage() {
	const visibility = Object.getOwnPropertyDescriptor(document, "visibilityState");
	Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
	document.dispatchEvent(new Event("visibilitychange"));
	if (visibility === undefined) {
		Reflect.deleteProperty(document, "visibilityState");
	} else {
		Object.defineProperty(document, "visibilityState", visibility);
	}
}

type Tab = Effect.Success<ReturnType<typeof openTab>>;

export const openBrowser = Effect.fnUntraced(function* (setting: Setting, device: Device) {
	const storage = yield* Latch.make(true);
	const state: BrowserState = { connection: { lost: false }, kept: memoryQueryStorage(), storage };
	const { connection } = state;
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
		return Effect.andThen(Effect.sync(hidesPage), view.unmount);
	});
	const open = Effect.fnUntraced(function* (path: string) {
		tabs.push(yield* openTab(device, setting, state, path));
	});
	return {
		close,
		comesOnline: Effect.suspend(() => {
			connection.lost = false;
			device.line.online();
			return Effect.andThen(
				Effect.promise(() => reactAct(async () => globalThis.dispatchEvent(new Event("online")))),
				Effect.forEach(tabs, ({ becomes }) => becomes("live"), { discard: true }),
			);
		}),
		goesOffline: Effect.suspend(() => {
			connection.lost = true;
			void device.line.disconnect();
			return Effect.forEach(tabs, ({ becomes }) => becomes("reconnecting"), { discard: true });
		}),
		isOffline: () => connection.lost,
		kept: state.kept.users,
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
