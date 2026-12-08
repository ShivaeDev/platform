import { Effect, Layer, Ref, SubscriptionRef } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { shareQuerySignals } from "#querySignals.ts";
import { appResume, ResumeSource, resumeSignal } from "#resume.ts";
import { failure, streams, times } from "#test/answers.ts";
import { automaticResumeClient } from "#test/automaticResumeClient.ts";
import { localEngine } from "#test/localEngine.ts";
import { Note } from "#test/notes.ts";
import { type Mark, markQuery, reRead } from "#test/reRead.ts";
import { syntheticNative, syntheticWindow } from "#test/resumeSources.ts";
import { settled } from "#test/settled.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

export type Resume = "the browser fires visibilitychange while visible" | "the browser fires online while visible" | "the native application resumes";
type Hidden = "the browser fires visibilitychange while hidden" | "the browser fires online while hidden";
type GlobalEvent = "online" | "visibilitychange";

interface Watching {
	automatic: ReturnType<typeof automaticResumeClient> | undefined;
	readonly watched: number[];
}

const resumeEngine = Effect.gen(function* () {
	const local = yield* localEngine;
	const browser = syntheticWindow();
	const native = syntheticNative();
	const unwatched: Watching = { automatic: undefined, watched: [] };
	local.runtime.addGlobalLayer(Layer.succeed(ResumeSource, appResume({ native: native.source, window: browser.window })));
	return {
		...local,
		...unwatched,
		browser,
		marked: new Map<number, Mark>(),
		native,
		signal: resumeSignal(local.clientRuntime),
		views: new Map<number, Atom.Atom<AsyncResult.AsyncResult<Note, unknown>>>(),
	};
});
type ResumeEngine = Effect.Success<typeof resumeEngine>;

function api(engine: ResumeEngine) {
	return engine.automatic?.api ?? engine.api;
}

// The plain client reads through Atom's own refresh-on-signal, so only the resume signal itself is the contract's work there.
function viewAtom(engine: ResumeEngine, id: number): Atom.Atom<AsyncResult.AsyncResult<Note, unknown>> {
	const query = api(engine).get.query({ id });
	if (engine.automatic !== undefined) {
		return query;
	}
	const existing = engine.views.get(id);
	if (existing !== undefined) {
		return existing;
	}
	const view = Atom.makeRefreshOnSignal(engine.signal)(query);
	shareQuerySignals(view, query);
	engine.views.set(id, view);
	return view;
}

function shownOf(engine: ResumeEngine, id: number) {
	return Effect.map(settled(engine.registry, viewAtom(engine, id)), (result) => {
		if (AsyncResult.isSuccess(result)) {
			return result.value.title;
		}
		return AsyncResult.isFailure(result) ? failure(result.cause) : "still loading";
	});
}

function readsOf(reads: readonly string[], id: number) {
	return reads.filter((label) => label === `get:${id}`).length;
}

function mark(engine: ResumeEngine) {
	for (const id of engine.watched) {
		engine.marked.set(id, markQuery(engine.registry, viewAtom(engine, id)));
	}
}

function automaticOf(engine: ResumeEngine) {
	if (engine.automatic === undefined) {
		throw new Error("Use the automaticLive trait before reading automatic streams");
	}
	return engine.automatic;
}

export const resumeStory = storyKit({
	clock: "test",
	create: () => resumeEngine,
	inspect: ({ browser, native, server }) => ({
		browserListeners: browser.listeners.size,
		nativeListeners: native.listeners.size,
		reads: Effect.runSync(SubscriptionRef.get(server.reads)),
	}),
	name: "notes resume",
	stages: ["client", "views"],
	verbs: (engine, story) => ({
		changeQuietly: (id: number, title: string) => {
			story.tell(`note ${id} is renamed to ${title} on the server without any hint`);
			return Ref.update(engine.server.stored, (all) => {
				const note = all.get(id);
				return note === undefined ? all : new Map([...all, [id, new Note({ ...note, title })]]);
			});
		},
		dispose: () => {
			story.tell("the client disposes its registry");
			engine.registry.dispose();
		},
		fireHidden: (event: Hidden) => {
			story.tell(event);
			engine.browser.fire(event.includes("online") ? "online" : "visibilitychange", "hidden");
		},
		globalWindowFires: (event: GlobalEvent) => {
			story.tell(`the global window fires ${event}`);
			mark(engine);
			window.dispatchEvent(new Event(event));
		},
		listeners: () => Effect.sync(() => ({ browser: engine.browser.listeners.size, native: engine.native.listeners.size })),
		openStreams: () => Effect.map(SubscriptionRef.get(automaticOf(engine).active), (count) => streams(count, "open")),
		reconnectionIntervalPasses: () => {
			story.tell("two seconds pass for the automatic live stream to reconnect");
			return TestClock.adjust("2 seconds");
		},
		resume: (trigger: Resume) => {
			story.tell(trigger);
			mark(engine);
			if (trigger === "the native application resumes") {
				engine.native.resume();
			} else {
				engine.browser.fire(trigger.includes("online") ? "online" : "visibilitychange");
			}
		},
		shown: (id: number) => shownOf(engine, id),
		streamsDrop: () =>
			Effect.gen(function* () {
				story.tell("the server ends every live stream");
				const automatic = automaticOf(engine);
				mark(engine);
				yield* automatic.disconnect;
				yield* until(SubscriptionRef.changes(automatic.active), (count) => count === 0, { name: "active subscriptions" });
			}),
		streamsOpened: () => Effect.map(SubscriptionRef.get(automaticOf(engine).opened), (count) => streams(count, "opened")),
		timesRead: (id: number) =>
			Effect.andThen(
				shownOf(engine, id),
				Effect.map(SubscriptionRef.get(engine.server.reads), (reads) => `read ${times(readsOf(reads, id))}`),
			),
		untilReRead: (id: number) => {
			story.tell(`note ${id} is re-read and the new title reaches its view`);
			return reRead(engine.registry, viewAtom(engine, id), engine.marked.get(id));
		},
	}),
});

export function automaticLive(resume: "native" | "browser") {
	return resumeStory.trait(
		"client",
		resume === "native"
			? "the client's bound queries go live automatically with the native resume source"
			: "the client's bound queries go live automatically and resume from the global window",
		(engine) =>
			Effect.gen(function* () {
				// Its own runtime holds only the source under test, so no other listener reaches the readouts.
				const runtime = yield* storyRuntime;
				if (resume === "native") {
					runtime.addGlobalLayer(Layer.succeed(ResumeSource, engine.native.source));
				}
				engine.automatic = automaticResumeClient(engine.server, runtime);
			}),
	);
}

export function watching(...ids: readonly number[]) {
	return resumeStory.trait("views", `the client watches ${ids.map((id) => `note ${id}`).join(" and ")}, each read once`, (engine) =>
		Effect.gen(function* () {
			for (const id of ids) {
				engine.registry.mount(viewAtom(engine, id));
				engine.watched.push(id);
			}
			for (const id of ids) {
				yield* shownOf(engine, id);
			}
		}),
	);
}
