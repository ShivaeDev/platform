import { Effect, Latch, Layer, Option, Stream, SubscriptionRef } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { RpcClient } from "effect/rpc";
import { browserDraftStorage } from "@shivaedev/client/adapters/browserDraftStorage.ts";
import type { ConnectionStatus } from "@shivaedev/contract/clientActivity.ts";
import { storyRuntime } from "@shivaedev/test-story/client/storyRuntime.ts";
import { screenAct } from "@shivaedev/test-story/server/adapters/screenAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { ScreenClock } from "@shivaedev/test-story/server/watchedClock.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import { bridgedStorage } from "#test/notes/bridgedStorage.ts";
import { browserAuth } from "#test/notes/browserAuth.ts";
import type { Device } from "#test/notes/devices.ts";
import type { Drawing } from "#test/notes/drawing.ts";
import { drawnBy } from "#test/notes/drawnBy.ts";
import { drawnByReact } from "#test/notes/drawnByReact.tsx";
import { dropsFocus } from "#test/notes/dropsFocus.ts";
import { formAtWork } from "#test/notes/formAtWork.ts";
import { hidesPage } from "#test/notes/hidesPage.ts";
import type { Host } from "#test/notes/openHost.ts";
import { type OwnStorage, ownStorage } from "#test/notes/ownStorage.ts";
import { loadsHead } from "#test/notes/pageHead.ts";
import type { Person } from "#test/notes/people.ts";
import { screenWork } from "#test/notes/screenWork.ts";
import { startsPage } from "#test/notes/startsPage.ts";
import type { StorageWork } from "#test/notes/storageWork.ts";
import { submitsForms } from "#test/notes/submitsForms.ts";
import { tabStorage } from "#test/notes/tabStorage.ts";
import { drawnByEffectUi } from "#test/notes/ui/drawnByEffect.ts";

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
	const work = yield* screenWork(host.faults);
	const drafts = tabStorage(parts.own.has("drafts behind a slow bridge") ? bridgedStorage(storage, stored) : browserDraftStorage);
	const drawing: Drawing = {
		auth,
		device: Layer.mergeAll(kept.layer, kept.ownWindow(), drafts.layer),
		early,
		parts,
		path,
		runtime,
		socket: { ...socket, runtime: factory },
		work,
	};
	const { act, announced, history, isCornerBehind, noticesIn, sent, view } = yield* drawnBy === "effect-ui"
		? drawnByEffectUi(drawing)
		: drawnByReact(drawing);
	dropsFocus(view.container);
	submitsForms(view.container, () => {
		connection.reloads = true;
	});
	const page = { act, root: view.container, tell };
	function isPending() {
		const { registry } = view;
		const { holds, isDown, isHolding } = host.faults;
		const session = registry.get(auth.session.atom);
		const checks = !(isHolding("session") || isHolding("change-password")) && (AsyncResult.isInitial(session) || !isDown("session"));
		const recalls = Effect.runSync(kept.remembered) !== null && Option.isNone(AsyncResult.value(session));
		return (
			isCornerBehind()
			|| (!connection.lost
				&& Effect.runSync(work.connectionStatus) === "live"
				&& (recalls
					|| ((formAtWork(view.container) ?? view.container.querySelector("[aria-busy=true]")) !== null
						&& !(holds("add") || holds("save") || isHolding("find") || isHolding("delete-account") || isHolding("change-password")))
					|| (checks && (session.waiting || registry.get(auth.signIn).waiting))
					|| (!isHolding("sign-out") && registry.get(auth.signOut).waiting)))
		);
	}
	const screen = {
		...page,
		activity: stored.whileBusy(work.activity),
		// A page for everybody looks the same before and after it knows who is there, so the answer itself says that the wait is over.
		pending: Object.assign(
			Stream.map(AtomRegistry.toStream(view.registry, auth.session.atom), () => ({ pending: isPending() })),
			{ current: Effect.sync(() => ({ pending: isPending() })) },
		),
		sync: work.sync,
		transport,
	};
	const driver = screenDriver(screen);
	yield* (connection.lost ? screenDriver({ ...screen, clock }) : driver).settle();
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
		const wire = screenDriver({
			...page,
			pending: Stream.map(SubscriptionRef.changes(connected), (up) => !((up || !work.isConnected()) && connection.made > 1)),
		});
		return Effect.andThen(
			wire.settle(),
			Effect.suspend(() => (work.isConnected() ? becomes("live") : driver.settle())),
		);
	});
	return {
		act,
		announced,
		becomes,
		closes: Effect.andThen(Effect.sync(hidesPage), Effect.andThen(drafts.closes, view.unmount)),
		driver,
		firstPaint,
		forgetsLeftPages: work.forgetsLeftPages,
		history,
		noticesIn,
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
				screenAct(
					tab().act,
					Effect.sync(() => {
						globalThis.dispatchEvent(new Event("online"));
					}),
				),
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
		showOtherTab: Effect.suspend(() => {
			tabs.unshift(...tabs.splice(-1));
			return tab().driver.settle();
		}),
		signIn: (person: Person) => device.visitor.seedCookies([setting.host.people.signsIn(person)]),
		storageAnswers: setting.stored.during(storage.open),
		storageStalls: storage.close,
		tab,
		tabs,
		timesConnected: () => connection.made,
	};
});

export type Browser = Effect.Success<ReturnType<typeof openBrowser>>;
