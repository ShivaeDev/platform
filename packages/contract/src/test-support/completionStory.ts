import { Deferred, Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestClock } from "effect/testing";
import { invalidationKeys } from "@shivaedev/changes/keys.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { isClientIdle, isClientSettled } from "#clientActivity.ts";
import { querySignals } from "#querySignals.ts";
import { answered, shown } from "#test/answers.ts";
import { completionEngine, records } from "#test/completionEngine.ts";
import { type Mark, markQuery, reRead } from "#test/reRead.ts";
import { settled } from "#test/settled.ts";

export const completionStory = storyKit({
	clock: "test",
	*create() {
		const marked: { mark: Mark | undefined } = { mark: undefined };
		return { ...(yield* completionEngine), ...marked };
	},
	inspect: ({ registry, state, view }) => ({ ...state, signals: registry.get(querySignals(view)) }),
	name: "query completion over a real socket",
	stages: ["access", "view"],
	verbs: (engine, story) => ({
		announce: (value: string) => {
			story.tell(`the server announces the record with value ${value}`);
			engine.mark = markQuery(engine.registry, engine.view);
			engine.state.value = value;
			return engine.reactivity.invalidate(invalidationKeys([records.item(1)]));
		},
		busy: () => until(engine.activity, (state) => !isClientIdle(state), { name: "busy client" }),
		closesOnceSettled: () => {
			story.tell("the screen closes at the moment its client settles");
			return until(engine.activity, isClientSettled, { name: "settled client" }).pipe(Effect.andThen(Effect.sync(() => engine.registry.dispose())));
		},
		failRefresh: () => {
			story.tell("the server fails the announced read");
			engine.mark = markQuery(engine.registry, engine.view);
			engine.state.failed = true;
			return engine.reactivity.invalidate(invalidationKeys([records.item(1)]));
		},
		holdsReads: () => {
			story.tell("the service starts holding each read, as a store that answers only when its timeout runs out does");
			engine.state.held = true;
		},
		idle: () => until(engine.activity, isClientIdle, { name: "idle client" }),
		open: () => {
			story.tell("the client opens the record's query");
			engine.view = engine.api.pushed.query();
			engine.registry.mount(engine.view);
		},
		read: () => {
			story.tell("the client reads the record once");
			return answered(engine.run(engine.api.pushed.run()), (value) => value);
		},
		recovers: () => {
			story.tell("the service recovers without announcing a change");
			engine.state.unavailable = false;
		},
		refreshed: () => reRead(engine.registry, engine.view, engine.mark),
		releaseAnswer: () => {
			story.tell("the server releases its held answer");
			return Deferred.succeed(engine.answer, undefined);
		},
		requestFinished: () => settled(engine.registry, engine.view),
		requestReceived: () => Deferred.await(engine.received),
		resume: () => {
			story.tell("the app resumes, as the browser coming back online or the page becoming visible again does");
			for (const resume of engine.resumes) {
				resume();
			}
		},
		secondsPass: (seconds: number) => {
			story.tell(`${seconds} seconds pass with the query open`);
			return TestClock.adjust(`${seconds} seconds`);
		},
		settles: () => until(engine.activity, isClientSettled, { name: "settled client" }),
		shown: () => Effect.sync(() => shown(engine.registry.get(engine.view), (value) => value)),
		signals: () => Effect.sync(() => engine.registry.get(querySignals(engine.view))),
		subscriptionAnswered: () =>
			until(
				AtomRegistry.toStream(engine.registry, querySignals(engine.view)),
				({ subscription }) => subscription === "open" || subscription === "refused",
				{ name: "answered subscription" },
			),
		waiting: () => Effect.sync(() => engine.registry.get(engine.view).waiting),
		work: () => Effect.map(engine.activity.current, ({ initialQueries, refreshingAtoms }) => ({ initialQueries, refreshingAtoms })),
	}),
});

export const refused = completionStory.trait("access", "the record's read policy refuses the subscription", ({ state }) => {
	state.allowed = false;
});
export const failed = completionStory.trait("access", "the query handler fails with ReadFailed", ({ state }) => {
	state.failed = true;
});

export function watching() {
	return completionStory.trait("view", "the client watches the pushed query", function* (engine) {
		engine.view = engine.api.pushed.query();
		engine.registry.mount(engine.view);
		yield* settled(engine.registry, engine.view);
	});
}

export const unavailable = completionStory.trait("access", "the query handler fails with ServiceUnavailable", ({ state }) => {
	state.unavailable = true;
});

export const broken = completionStory.trait("access", "the query handler dies on a full disk", ({ state }) => {
	state.broken = true;
});

export const held = completionStory.trait("access", "the server holds its answer", ({ state }) => {
	state.held = true;
});
