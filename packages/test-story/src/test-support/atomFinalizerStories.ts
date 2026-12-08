import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { storyKit } from "#server/storyKit.ts";

const oil = Atom.make(1);

const reading = Atom.make(
	Effect.gen(function* () {
		const registry = yield* AtomRegistry.AtomRegistry;
		yield* Effect.addFinalizer(() => Effect.sync(() => registry.get(oil)));
		return "lit";
	}),
);

const quiet = Atom.make(
	Effect.as(
		Effect.addFinalizer(() => Effect.void),
		"lit",
	),
);

const lanterns = storyKit({
	*create() {
		return yield* Effect.acquireRelease(
			Effect.sync(() => AtomRegistry.make()),
			(registry) => Effect.sync(() => registry.dispose()),
		);
	},
	name: "lantern",
	stages: [],
	verbs: (registry, story) => ({
		light: (lantern: "a lantern that checks its oil as it goes out" | "a lantern that goes out quietly") => {
			story.tell(`the keeper lights ${lantern}`);
			registry.mount(lantern === "a lantern that goes out quietly" ? quiet : reading);
		},
	}),
});

lanterns.it("an atom finalizer reads its disposed registry", [], ({ light }) => {
	light("a lantern that checks its oil as it goes out");
});

lanterns.it("an atom finalizer reads nothing", [], ({ light }) => {
	light("a lantern that goes out quietly");
});
