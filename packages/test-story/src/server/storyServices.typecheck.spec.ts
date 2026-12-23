import { Context, Data, Effect, Layer } from "effect";
import { expectTypeOf, it } from "vitest";
import { type StoryKit, storyKit, type Trait } from "#server/storyKit.ts";

class Count extends Context.Service<Count, number>()("@shivaedev/test-story/services/Count") {}

class Missing extends Context.Service<Missing, number>()("@shivaedev/test-story/services/Missing") {}

class Selected extends Context.Service<Selected, string>()("@shivaedev/test-story/services/Selected") {}

class Stuck extends Data.TaggedError("Stuck") {}

interface Engine {
	count: number;
}

it("infers engines and services from hooks that return an Effect beside a generator run hook", () => {
	const kit = storyKit({
		after: {
			built: (engine) =>
				Effect.map(Count, (count) => {
					engine.count = count;
				}),
		},
		create: () => Effect.map(Count, (count): Engine => ({ count })),
		layer: Layer.succeed(Count, 1),
		name: "effect hooks",
		run: {
			maxSteps: 1,
			*step() {
				yield* Effect.fail(new Stuck());
			},
		},
		stages: ["built"],
		verbs: (engine) => ({ count: () => engine.count }),
	});

	expectTypeOf(kit).toEqualTypeOf<StoryKit<Engine, "built", { count: () => number }, Effect.Effect<never, Stuck>, Count>>();
	expectTypeOf(kit.trait("built", "the count is read", () => Effect.asVoid(Count))).toEqualTypeOf<Trait<Engine, "built", Count>>();
});

it("offers no trait stage when the stage list is empty", () => {
	const collection = storyKit({
		create: () => new Set<string>(),
		name: "collection",
		stages: [],
		verbs: (items) => ({ add: (item: string) => items.add(item) }),
	});

	expectTypeOf(collection).toEqualTypeOf<StoryKit<Set<string>, never, { add: (item: string) => Set<string> }, never, never>>();
	// @ts-expect-error A kit with no stages cannot accept a staged trait.
	collection.trait("configured", "the collection starts empty", (items) => items.clear());
});

it("hands the services a stage returns to traits, verbs and the body, never to create", () => {
	const kit = storyKit({
		after: { database: () => Effect.succeed(Context.make(Selected, "selected")) },
		create: () => ({}),
		inspect: () => Selected,
		name: "stage services",
		stages: ["database"],
		verbs: () => ({ selected: () => Selected }),
	});
	kit.it(
		"reads stage-provided services",
		[kit.trait("database", "the selected service is read", () => Effect.asVoid(Selected))],
		function* ({ selected }) {
			expectTypeOf(yield* selected()).toEqualTypeOf<string>();
			expectTypeOf(yield* Selected).toEqualTypeOf<string>();
		},
	);
	// @ts-expect-error Neither the worker Layer nor a stage provides Missing.
	kit.it("rejects missing services", [kit.trait("database", "a service is missing", () => Effect.asVoid(Missing))]);
	// @ts-expect-error Creation runs before stage-provided services are available.
	storyKit({
		after: { database: () => Context.make(Selected, "selected") },
		create: () => Effect.as(Selected, {}),
		name: "creation before selection",
		stages: ["database"],
		verbs: () => ({}),
	});
});

it("provides every hook, trait and body with a Scope", () => {
	const scoped = storyKit({
		after: {
			*built() {
				yield* Effect.addFinalizer(() => Effect.void);
			},
		},
		*create() {
			return yield* Effect.acquireRelease(Effect.succeed({ open: true }), () => Effect.void);
		},
		*inspect(engine) {
			yield* Effect.addFinalizer(() => Effect.void);
			return engine.open;
		},
		name: "scoped",
		run: {
			maxSteps: 1,
			*step() {
				yield* Effect.addFinalizer(() => Effect.void);
			},
		},
		stages: ["built"],
		verbs: () => ({}),
	});

	scoped.it(
		"accepts scoped traits and bodies without a worker Scope",
		[
			scoped.trait("built", "a resource is open", function* () {
				yield* Effect.addFinalizer(() => Effect.void);
			}),
		],
		function* () {
			yield* Effect.addFinalizer(() => Effect.void);
		},
	);
});

it("refuses a wrapper or an inspect hook that needs a service the layer does not provide", () => {
	storyKit({
		// @ts-expect-error A wrapper cannot add a service unavailable from the worker Layer.
		around: (effect) => Effect.flatMap(Missing, () => effect),
		create: () => ({}),
		name: "missing wrapper service",
		stages: ["built"],
		verbs: () => ({}),
	});
	// @ts-expect-error An inspect hook needs a Layer for its service.
	storyKit({
		create: () => ({}),
		inspect: () => Missing,
		name: "missing inspect service",
		stages: [],
		verbs: () => ({}),
	});
});
