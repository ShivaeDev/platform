import { Cause, Effect, Layer, Result, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Rpc, RpcClient, RpcGroup } from "effect/rpc";
import { contract } from "@shivaedev/contract/contract.ts";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { validateLiveGroup } from "@shivaedev/contract/liveGroup.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { SensitiveFieldConflict } from "@shivaedev/errors/schemaFieldScope.ts";
import { InvalidRedactionMask } from "@shivaedev/errors/wireMask.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { layerLiveMemoryProtocol } from "#contract/liveMemoryProtocol.ts";
import { layerMemoryProtocol } from "#contract/testing.ts";

const LoggedSet = Schema.Struct({ reps: Schema.Number.annotate({ sensitive: true }) });
const HiddenSets = Schema.Struct({ best: LoggedSet, logged: LoggedSet });
const Attempts = Schema.Number.check(Schema.isGreaterThan(0));
const Exhausted = Schema.Struct({ attempts: Attempts });
class SetRefused extends Schema.TaggedError<SetRefused>()("SetRefused", { reps: Schema.Number.annotate({ sensitive: true }) }) {}
const shownSets = { best: { reps: 12 }, logged: { reps: 8 } };
const PublicSet = Schema.Struct({ reps: Schema.Number });
// The generated wire's success names reps without sensitivity, as the build derives it from run's type.
const SetsModule = defineModule({
	name: "Sets",
	operations: [
		command("read", {
			invalidates: () => [],
			*run() {
				const read = yield* Effect.succeed(shownSets);
				if (read.logged.reps > read.best.reps) {
					return yield* new SetRefused({ reps: read.logged.reps });
				}
				return read;
			},
		}),
	],
	wire: { read: { rejections: { SetRefused }, success: Schema.Struct({ best: PublicSet, logged: PublicSet }) } },
});
const groups = {
	"a group whose best set shows reps that its logged set hides": RpcGroup.make(
		Rpc.make("Sets.read", { error: Exhausted, success: Schema.Struct({ best: Schema.Struct({ reps: Schema.Number }), logged: LoggedSet }) }),
	),
	"a group whose failure hides a positive count behind a mask of zero": RpcGroup.make(
		Rpc.make("Sets.read", {
			error: Schema.Struct({ attempts: Attempts.annotate({ redactionMask: 0, sensitive: true }) }),
			success: HiddenSets,
		}),
	),
	"a group whose sets all hide their reps": RpcGroup.make(Rpc.make("Sets.read", { error: Exhausted, success: HiddenSets })),
};

const Best = query("best", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.Number });
const Workouts = contract("Workouts", { queries: [Best] });
export type ServedWorkouts = "the contract" | "the contract behind a check of its application group";

function shownBest(result: AsyncResult.AsyncResult<number, unknown>) {
	if (AsyncResult.isSuccess(result)) {
		return String(result.value);
	}
	const defect = AsyncResult.isFailure(result) ? Result.getOrUndefined(Cause.findDefect(result.cause)) : undefined;
	return defect instanceof Error ? `failed: ${defect.message}` : "still waiting";
}

export type SetGroup = keyof typeof groups;

const sets = shownSets;

function refusedOrDie(defect: unknown) {
	return defect instanceof SensitiveFieldConflict || defect instanceof InvalidRedactionMask
		? Effect.succeed(`refused: ${defect.message}`)
		: Effect.die(defect);
}

export const memoryGroups = storyKit({
	create: () => ({}),
	name: "contract groups served in memory",
	stages: [],
	verbs: (_state, story) => ({
		readBest: (served: ServedWorkouts) => {
			story.tell(`a client spec serves ${served} in memory and mounts its live best query until it settles`);
			const handlers = Workouts.application.toLayer({ "Workouts.best": () => Effect.succeed(12) });
			const whole = layerLiveMemoryProtocol(Workouts, handlers);
			// The compiler keeps the application group out of layerLiveMemoryProtocol, so the check it runs for an untyped caller runs here.
			const protocol = served === "the contract" ? whole : Layer.unwrap(Effect.as(validateLiveGroup(Workouts.application), whole));
			const client = makeClient({ workouts: Workouts }, { protocol, url: `memory://workouts/${served}` });
			return Effect.gen(function* () {
				const best = client.api.workouts.best.query();
				const registry = yield* AtomRegistry.AtomRegistry;
				yield* Effect.acquireRelease(
					Effect.sync(() => registry.mount(best)),
					(stop) => Effect.sync(stop),
				);
				yield* Effect.exit(AtomRegistry.getResult(registry, best, { suspendOnWaiting: true }));
				return shownBest(registry.get(best));
			}).pipe(
				Effect.provide(
					Layer.effect(
						AtomRegistry.AtomRegistry,
						Effect.acquireRelease(Effect.sync(AtomRegistry.make), (registry) => Effect.sync(() => registry.dispose())),
					),
				),
				Effect.scoped,
			);
		},
		readModuleSets: () => {
			story.tell(
				"a module spec serves a defined module whose rejection hides reps while its generated success names reps in memory, and reads its sets",
			);
			const protocol = layerMemoryProtocol(SetsModule.application).pipe(
				Layer.provide(SetsModule.application.toLayer({ "Sets.read": () => Effect.succeed(sets) })),
			);
			return RpcClient.make(SetsModule.application).pipe(
				Effect.flatMap((client) => client["Sets.read"]()),
				Effect.provide(protocol),
				Effect.scoped,
				Effect.catchDefect(refusedOrDie),
			);
		},
		readSets: (name: SetGroup, sensitiveKeys?: readonly string[]) => {
			story.tell(
				`a module spec serves ${name} in memory${sensitiveKeys === undefined ? "" : `, listing ${sensitiveKeys.join(", ")} as sensitive keys`}, and reads its sets`,
			);
			const group = groups[name];
			const protocol = layerMemoryProtocol(group, sensitiveKeys === undefined ? {} : { sensitiveKeys }).pipe(
				Layer.provide(group.toLayer({ "Sets.read": () => Effect.succeed(sets) })),
			);
			return RpcClient.make(group).pipe(
				Effect.flatMap((client) => client["Sets.read"]()),
				Effect.provide(protocol),
				Effect.scoped,
				Effect.catchDefect(refusedOrDie),
			);
		},
	}),
});
