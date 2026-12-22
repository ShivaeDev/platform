import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { LiveConnection } from "#automaticLive.ts";
import { shown } from "#test/answers.ts";
import { type DeniedEngine, deniedEngine } from "#test/deniedEngine.ts";
import { settled } from "#test/settled.ts";

function shownOf(engine: DeniedEngine) {
	return Effect.map(settled(engine.registry, engine.view), (result) => shown(result, (value) => value));
}
export const deniedStory = storyKit({
	clock: "test",
	create: () => deniedEngine,
	inspect: ({ access, attempts }) => ({ access, attempts }),
	name: "settled live rejections",
	stages: ["answer", "view"],
	verbs: (engine, story) => ({
		allow: () => {
			story.tell("the record becomes readable without notifying the client");
			engine.access.allowed = true;
			engine.access.rejection = "denied";
		},
		attempts: () => Effect.sync(() => engine.attempts.length),
		commandSucceeds: () => {
			story.tell("a command from the client succeeds and is reflected");
			return engine.run(engine.api.touch.run());
		},
		minutePasses: () => {
			story.tell("the page stays open for a minute");
			return TestClock.adjust("1 minute");
		},
		policyChecks: () => Effect.sync(() => engine.access.checks),
		resume: () => {
			story.tell("the application resumes");
			engine.native.resume();
		},
		shown: () => shownOf(engine),
		untilLive: () =>
			until(AtomRegistry.toStream(engine.registry, engine.api[LiveConnection].status), (status) => status.connection === "live", {
				name: "live connection status",
			}),
	}),
});
export function rejected(rejection: "denied" | "NotFound" | "Rejected") {
	return deniedStory.trait("answer", `the server answers with ${rejection}`, (engine) => {
		engine.access.rejection = rejection;
	});
}
export function watching(query: "pushed" | "unkeyed" = "pushed") {
	const opened = query === "pushed" ? "a pushed live query" : "a pushed live query that declares no reads";
	return deniedStory.trait("view", `the page opens ${opened}`, (engine) =>
		Effect.gen(function* () {
			engine.view = engine.api[query].query();
			engine.registry.mount(engine.view);
			yield* shownOf(engine);
			yield* until(
				AtomRegistry.toStream(engine.registry, engine.api[LiveConnection].status),
				(status) => status.connection === (engine.access.allowed ? "live" : "failed"),
				{ name: "live connection status" },
			);
		}),
	);
}
