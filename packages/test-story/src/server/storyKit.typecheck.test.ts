import { Context, Data, type DateTime, Effect, Layer } from "effect";
import { expectTypeOf, it } from "vitest";
import { type Story, type StoryKit, type StoryTest, storyKit, type Trait } from "#server/storyKit.ts";
import type { StoryClock, StoryTestOptions } from "#server/storyOptions.ts";

class Library extends Context.Service<Library, { readonly lend: Effect.Effect<void, Overdue> }>()("@shivaedev/test-story/types/Library") {}

class Ledger extends Context.Service<Ledger, number>()("@shivaedev/test-story/types/Ledger") {}

class Clerk extends Context.Service<Clerk, string>()("@shivaedev/test-story/types/Clerk") {}

class Overdue extends Data.TaggedError("Overdue") {}

class Lost extends Data.TaggedError("Lost") {}

class Overflowing extends Data.TaggedError("Overflowing") {}

class Muddled extends Data.TaggedError("Muddled") {}

class Stuck extends Data.TaggedError("Stuck") {}

interface Shelf {
	books: number;
}

const shelf = storyKit({
	*create() {
		const shelfOf: Shelf = { books: yield* Ledger };
		return shelfOf;
	},
	inspect: (state) => Effect.map(Clerk, (clerk) => ({ books: state.books, clerk })),
	layer: Layer.mergeAll(Layer.succeed(Ledger, 0), Layer.succeed(Clerk, "Ada")),
	name: "shelf",
	run: {
		*diagnose() {
			yield* new Muddled();
			return "the clerk lost count";
		},
		*failed(state) {
			if (state.books > 9) {
				return yield* new Overflowing();
			}
			return undefined;
		},
		maxSteps: 1,
		*step() {
			yield* new Lost();
		},
	},
	runIf: { configured: true, requirement: "set SHELF_URL to count the books" },
	stages: ["built", "stocked"],
	verbs: (state, story) => ({
		clerk: {
			counts: () => state.books,
			waits: () =>
				story.runUntil(function* (current) {
					yield* Clerk;
					if (current.books < 0) {
						return yield* new Stuck();
					}
					return current.books > 0;
				}),
		},
	}),
});

type Waits = Effect.Effect<void, Lost | Muddled | Overflowing | Stuck, Clerk>;

type Run = Effect.Effect<never, Lost, never> | Effect.Effect<never, Muddled, never> | Effect.Effect<never, Overflowing, never>;

it("infers the engine, the stages, the verbs and what the layer provides from the definition", () => {
	expectTypeOf(shelf).toEqualTypeOf<
		StoryKit<Shelf, "built" | "stocked", { clerk: { counts: () => number; waits: () => Waits } }, Run, Clerk | Ledger>
	>();
});

it("hands the test body the verbs and the story", () => {
	shelf.it("counts the books", [], function* ({ clerk, story }) {
		expectTypeOf(clerk.counts()).toEqualTypeOf<number>();
		expectTypeOf(story).toEqualTypeOf<Story<Shelf, Run, "built" | "stocked", { clerk: { counts: () => number; waits: () => Waits } }>>();
		expectTypeOf(clerk.waits()).toEqualTypeOf<Waits>();
		yield* clerk.waits();
	});
});

it("keeps every modifier's inferred story signature when the kit has a run condition", () => {
	type Test = StoryTest<Shelf, "built" | "stocked", { clerk: { counts: () => number; waits: () => Waits } }, Run, Clerk | Ledger>;

	expectTypeOf(shelf.it.fails).toEqualTypeOf<Test>();
	expectTypeOf(shelf.it.only).toEqualTypeOf<Test>();
	expectTypeOf(shelf.it.skip).toEqualTypeOf<Test>();
	expectTypeOf(shelf.it.runIf({ configured: true, requirement: "set SHELF_URL to count the books" })).toEqualTypeOf<Test>();
});

it("takes a run requirement that names what is missing, never a bare boolean", () => {
	// @ts-expect-error A story condition names what it needs, so a skip is never silent.
	shelf.it.runIf(true);
	// @ts-expect-error A skip on the environment goes through runIf, which names what is missing.
	shelf.it.skipIf(true);
	// @ts-expect-error A kit condition names what it needs, so a skip is never silent.
	storyKit({ create: () => Effect.succeed({}), name: "silent", runIf: true, stages: [], verbs: () => ({}) });
});

it("takes traits and body effects whose services the layer provides", () => {
	const counted = shelf.trait("built", "the ledger is counted", function* (state) {
		state.books = yield* Ledger;
	});
	expectTypeOf(counted).toEqualTypeOf<Trait<Shelf, "built" | "stocked", Ledger>>();

	shelf.it("counts the ledger", [shelf.traits(counted)], function* () {
		yield* Ledger;
	});
});

it("refuses traits and body effects that need a service the layer does not provide", () => {
	const lent = shelf.trait("stocked", "a book is lent out", function* () {
		const library = yield* Library;
		yield* library.lend;
	});

	// @ts-expect-error The kit's layer does not provide the Library a trait needs.
	shelf.it("lends a book", [lent]);
	// @ts-expect-error The kit's layer does not provide the Library the body needs.
	shelf.it("lends a book", [], function* () {
		yield* Library;
	});
});

it("refuses a hook that needs a service the layer does not provide", () => {
	// @ts-expect-error The kit has no layer to provide the Ledger that create needs.
	storyKit({
		*create() {
			const shelfOf: Shelf = { books: yield* Ledger };
			return shelfOf;
		},
		name: "shelf",
		stages: ["built"],
		verbs: () => ({}),
	});
});

it("needs no layer for hooks that are plain functions", () => {
	const plain = storyKit({
		after: { built: () => undefined },
		create: (): Shelf => ({ books: 0 }),
		name: "shelf",
		stages: ["built"],
		verbs: () => ({}),
	});

	expectTypeOf(plain).toEqualTypeOf<StoryKit<Shelf, "built", Record<never, never>, never, never>>();
});

it("takes only the stages the kit declares", () => {
	// @ts-expect-error A trait names one of the kit's stages.
	shelf.trait("sold", "the shelf is sold", () => undefined);
	storyKit({
		// @ts-expect-error An after hook names one of the kit's stages.
		after: { sold: () => undefined },
		create: (): Shelf => ({ books: 0 }),
		name: "shelf",
		stages: ["built"],
		verbs: () => ({}),
	});
});

it("restricts kit and per-story clocks to controlled time", () => {
	expectTypeOf<StoryClock>().toEqualTypeOf<"test" | DateTime.Utc>();
	expectTypeOf<StoryTestOptions["clock"]>().toEqualTypeOf<StoryClock | undefined>();

	// @ts-expect-error Stories cannot select wall time.
	shelf.it("counts", [], undefined, { clock: "live" });
	// @ts-expect-error Kits cannot select wall time.
	storyKit({ clock: "live", create: () => ({}), name: "live", stages: [], verbs: () => ({}) });
});
