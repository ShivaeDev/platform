import { createMemoryHistory } from "@tanstack/react-router";
import { Effect, Latch, Layer, Option, Stream, SubscriptionRef } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { RpcClient } from "effect/rpc";
import { StrictMode } from "react";
import type { ConnectionStatus } from "@shivaedev/contract/clientActivity.ts";
import { browserDraftStorage } from "@shivaedev/form/adapters/browserDraftStorage.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { storyRuntime } from "@shivaedev/test-story/client/storyRuntime.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { ScreenClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { clientApp } from "#client/app.ts";
import { confirmEmailPage } from "#client/confirmEmailPage.ts";
import { App } from "#test/notes/App.tsx";
import { accountModule } from "#test/notes/accountModule.tsx";
import type { AppParts } from "#test/notes/appParts.ts";
import { bridgedStorage } from "#test/notes/bridgedStorage.ts";
import { browserAuth } from "#test/notes/browserAuth.ts";
import { ConfirmFrame } from "#test/notes/ConfirmFrame.tsx";
import type { Device } from "#test/notes/devices.ts";
import { diaryModule } from "#test/notes/diaryModule.tsx";
import { dropsFocus } from "#test/notes/dropsFocus.ts";
import { hidesPage } from "#test/notes/hidesPage.ts";
import { marketingModule } from "#test/notes/marketingModule.tsx";
import { notesModule } from "#test/notes/module.tsx";
import type { Host } from "#test/notes/openHost.ts";
import { type OwnStorage, ownStorage } from "#test/notes/ownStorage.ts";
import { loadsHead } from "#test/notes/pageHead.ts";
import type { Person } from "#test/notes/people.ts";
import { routing } from "#test/notes/routing.tsx";
import { screenWork } from "#test/notes/screenWork.ts";
import { sentPage } from "#test/notes/sentPage.tsx";
import { startsPage } from "#test/notes/startsPage.ts";
import type { StorageWork } from "#test/notes/storageWork.ts";
import { submitsForms } from "#test/notes/submitsForms.ts";
import { tabStorage } from "#test/notes/tabStorage.ts";

interface Setting {
	readonly clock: ScreenClock;
	readonly host: Host;
	readonly parts: AppParts;
	readonly stored: StorageWork;
	readonly tell: (line: string) => void;
}

interface BrowserState {
	readonly connection: { lost: boolean; made: number; reloads: boolean };
	readonly kept: OwnStorage;
	readonly storage: Latch.Latch;
}

const openTab = Effect.fnUntraced(function* (
	{ fetch, socket, transport }: Device,
	{ clock, host, parts, stored, tell }: Setting,
	{ connection, kept, storage }: BrowserState,
	path: string,
	early: string,
) {
	const firstPaint = parts.theme === undefined ? undefined : loadsHead(parts.theme);
	yield* startsPage(host, () => {
		connection.reloads = true;
	});
	const factory = yield* storyRuntime;
	const connected = yield* SubscriptionRef.make(false);
	const failed = yield* SubscriptionRef.make(false);
	factory.addGlobalLayer(
		Layer.succeed(RpcClient.ConnectionHooks, {
			onConnect: Effect.suspend(() => {
				connection.made += 1;
				return SubscriptionRef.set(connected, true);
			}),
			onDisconnect: Effect.andThen(SubscriptionRef.set(connected, false), SubscriptionRef.set(failed, true)),
		}),
	);
	factory.addGlobalLayer(host.spans.layer);
	const runtime = factory(Layer.empty);
	const auth = browserAuth(fetch, runtime);
	const marketed = parts.own.has("marketing pages");
	const modules = [
		accountModule(parts),
		notesModule(parts),
		diaryModule(parts),
		confirmEmailPage({ frame: ConfirmFrame }),
		...(marketed ? [marketingModule] : []),
	];
	const work = yield* screenWork(clientApp(modules, { ...socket, runtime: factory }), host.faults);
	const noticeCorner = `notices-${crypto.randomUUID()}`;
	const routes = routing({ noticeCorner, parts, runtime });
	const sent = marketed ? yield* sentPage(modules, { ...routes, auth }, path, early) : undefined;
	const drafts = tabStorage(parts.own.has("drafts behind a slow bridge") ? bridgedStorage(storage, stored) : browserDraftStorage);
	const device = Layer.merge(kept.layer, drafts.layer);
	const history = createMemoryHistory({ initialEntries: [path] });
	const shows = sent?.shows ?? render;
	const view = yield* shows(
		<StrictMode>
			<App app={work.app} auth={auth} history={history} routes={routes} storage={device} />
		</StrictMode>,
		parts.onCaughtError === undefined ? undefined : { onCaughtError: parts.onCaughtError },
	);
	dropsFocus(view.container);
	submitsForms(view.container, () => {
		connection.reloads = true;
	});
	const page = { act: reactAct, root: view.container, tell };
	const screen = {
		...page,
		activity: stored.whileBusy(work.activity),
		pending: () => {
			const { registry } = view;
			const { holds, isDown, isHolding } = host.faults;
			const session = registry.get(auth.session.atom);
			const checks = !isHolding("session") && (AsyncResult.isInitial(session) || !isDown("session"));
			const recalls = Effect.runSync(kept.remembered) !== null && Option.isNone(AsyncResult.value(session));
			return (
				!connection.lost
				&& Effect.runSync(work.connectionStatus) === "live"
				&& (recalls
					|| (view.container.querySelector("[aria-busy=true]") !== null
						&& !(holds("add") || holds("save") || isHolding("find") || isHolding("delete-account")))
					|| (checks && (session.waiting || registry.get(auth.signIn).waiting))
					|| (!isHolding("sign-out") && registry.get(auth.signOut).waiting))
			);
		},
		sync: work.sync,
		transport,
	};
	const driver = screenDriver(screen);
	// The first page of a run also compiles the app's code, which takes seconds on a busy machine.
	yield* (connection.lost ? screenDriver({ ...screen, clock }) : driver).settle({ timeoutMs: 10_000 });
	if (connection.lost && (yield* work.connectionStatus) !== "live") {
		yield* screenDriver({ ...page, pending: Stream.map(SubscriptionRef.changes(failed), (done) => !done) }).settle();
	}
	// The client says that it reconnects only once it has done so for a while, so the clock moves on, but not before the socket has gone or come.
	function becomes(status: ConnectionStatus) {
		const wire = screenDriver({ ...page, pending: Stream.map(SubscriptionRef.changes(connected), (up) => up !== (status === "live")) });
		const client = screenDriver({ ...page, clock, pending: work.isNot(status) });
		return Effect.andThen(Effect.andThen(wire.settle(), client.settle()), Effect.suspend(driver.settle));
	}
	const reconnects = Effect.suspend(() => {
		const wire = screenDriver({ ...page, pending: Stream.map(SubscriptionRef.changes(connected), (up) => !(up && connection.made > 1)) });
		return Effect.andThen(wire.settle(), becomes("live"));
	});
	return {
		becomes,
		closes: Effect.andThen(Effect.sync(hidesPage), Effect.andThen(drafts.closes, view.unmount)),
		driver,
		firstPaint,
		forgetsLeftPages: work.forgetsLeftPages,
		history,
		noticesIn: () => document.querySelector(`.${noticeCorner}`),
		reconnects,
		sent,
		view,
	};
});

type Tab = Effect.Success<ReturnType<typeof openTab>>;

export const openBrowser = Effect.fnUntraced(function* (setting: Setting, device: Device) {
	const storage = yield* Latch.make(true);
	const state: BrowserState = { connection: { lost: false, made: 0, reloads: false }, kept: yield* ownStorage, storage };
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
		const { closes } = tab();
		tabs.pop();
		return closes;
	});
	const open = Effect.fnUntraced(function* (path: string, early = "") {
		tabs.push(yield* openTab(device, setting, state, path, early));
	});
	function connectionBecomes(status: ConnectionStatus) {
		connection.lost = status !== "live";
		return Effect.forEach(tabs, (shown) => shown.becomes(status), { discard: true });
	}
	const reload = Effect.suspend(() => {
		const { href } = tab().history.location;
		return Effect.andThen(close, open(href));
	});
	return {
		becomes: connectionBecomes,
		close,
		comesOnline: Effect.suspend(() => {
			device.line.online();
			return Effect.andThen(
				Effect.promise(() => reactAct(async () => globalThis.dispatchEvent(new Event("online")))),
				connectionBecomes("live"),
			);
		}),
		goesOffline: Effect.suspend(() => {
			void device.line.disconnect();
			return connectionBecomes("reconnecting");
		}),
		isOffline: () => connection.lost,
		kept: state.kept.notes,
		losesStoredData: state.kept.emptied,
		olderSession: state.kept.olderSession,
		open,
		reload,
		reloadsIfAsked: Effect.suspend(() => {
			const asked = connection.reloads;
			connection.reloads = false;
			return asked ? reload : Effect.void;
		}),
		remembered: state.kept.remembered,
		showOtherTab: Effect.sync(() => tabs.unshift(...tabs.splice(-1))),
		signIn: (person: Person) => device.visitor.seedCookies([setting.host.people.signsIn(person)]),
		storageAnswers: setting.stored.during(storage.open),
		storageStalls: storage.close,
		tab,
		tabs,
		timesConnected: () => connection.made,
	};
});

export type Browser = Effect.Success<ReturnType<typeof openBrowser>>;
