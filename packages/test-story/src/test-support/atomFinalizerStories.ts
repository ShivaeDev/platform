import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { vi } from "vitest";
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

const lit = Effect.acquireRelease(
	Effect.sync(() => AtomRegistry.make()),
	(registry) => Effect.sync(() => registry.dispose()),
);

function lanternVerbs(registry: AtomRegistry.AtomRegistry, story: { readonly tell: (line: string) => void }) {
	return {
		light: (lantern: "a lantern that checks its oil as it goes out" | "a lantern that goes out quietly") => {
			story.tell(`the keeper lights ${lantern}`);
			registry.mount(lantern === "a lantern that goes out quietly" ? quiet : reading);
		},
	};
}

const lanterns = storyKit({ create: () => lit, name: "lantern", stages: [], verbs: lanternVerbs });

const watchedLanterns = storyKit({
	*create() {
		yield* Effect.acquireRelease(
			Effect.sync(() => vi.spyOn(console, "log")),
			(spy) => Effect.sync(() => spy.mockRestore()),
		);
		return yield* lit;
	},
	name: "watched lantern",
	stages: [],
	verbs: lanternVerbs,
});

lanterns.it("an atom finalizer reads its disposed registry", [], ({ light }) => {
	light("a lantern that checks its oil as it goes out");
});

lanterns.it("an atom finalizer reads nothing", [], ({ light }) => {
	light("a lantern that goes out quietly");
});

watchedLanterns.it("an atom finalizer reads its disposed registry while the kit spies on console.log", [], ({ light }) => {
	light("a lantern that checks its oil as it goes out");
});
