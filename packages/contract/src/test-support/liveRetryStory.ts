import { Clock, Deferred, Effect, Layer, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { RpcClientError } from "effect/rpc/RpcClientError";
import { SocketReadError } from "effect/socket/Socket";
import { TestClock } from "effect/testing";
import { NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { live } from "#live.ts";

const disconnected = new RpcClientError({ reason: new SocketReadError({ cause: new Error("connection dropped") }) });
type Mode = "online" | "transport drop" | "server outage" | "declared outage" | "missing record";
const declared = {
	"declared outage": new ServiceUnavailable({ message: "Reports are resting." }),
	"missing record": new NotFound({ message: "No such report." }),
};
const retryEngine = Effect.gen(function* () {
	const clock = yield* Clock.Clock;
	const runtime = Atom.context({ memoMap: Layer.makeMemoMapUnsafe() })(Layer.succeed(Clock.Clock, clock));
	const state: { mode: Mode; dropped: Deferred.Deferred<never, RpcClientError> } = {
		dropped: yield* Deferred.make<never, RpcClientError>(),
		mode: "online",
	};
	const attempts: number[] = [];
	const stream = Stream.unwrap(
		Effect.sync((): Stream.Stream<{ readonly _tag: "Delivered" }, RpcClientError | ServiceUnavailable | NotFound> => {
			attempts.push(clock.currentTimeMillisUnsafe());
			if (state.mode === "transport drop") {
				return Stream.fail(disconnected);
			}
			if (state.mode === "server outage") {
				return Stream.die(new Error("server unavailable"));
			}
			if (state.mode === "declared outage" || state.mode === "missing record") {
				return Stream.fail(declared[state.mode]);
			}
			return Stream.concat(Stream.succeed({ _tag: "Delivered" } as const), Stream.drain(Stream.fromEffect(Deferred.await(state.dropped))));
		}),
	);
	const resume = Atom.make(0);
	const subscription = live(runtime, { resume, stream });
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(value) => Effect.sync(() => value.dispose()),
	);
	registry.mount(subscription.connection);
	function waitForConnection(connection: "live" | "reconnecting" | "failed") {
		return until(AtomRegistry.toStream(registry, subscription.status), (status) => status.connection === connection, {
			name: "live connection status",
		});
	}
	yield* waitForConnection("live");
	return { attempts, registry, resume, state, subscription, waitForConnection };
});
export const liveRetryStory = storyKit({
	clock: "test",
	create: () => retryEngine,
	inspect: ({ attempts, state }) => ({ attempts, mode: state.mode }),
	name: "live transport recovery",
	stages: [],
	verbs: (engine, story) => ({
		attempts: () => Effect.sync(() => engine.attempts.length),
		connection: () => Effect.sync(() => engine.registry.get(engine.subscription.status).connection),
		drop: (mode: Exclude<Mode, "online">) =>
			Effect.gen(function* () {
				story.tell(
					mode in declared
						? `the connection drops and the server answers the reopened subscription with a ${mode}`
						: `the live connection suffers a ${mode}`,
				);
				engine.state.mode = mode;
				yield* Deferred.fail(engine.state.dropped, disconnected);
				yield* engine.waitForConnection("reconnecting");
				if (mode in declared) {
					yield* TestClock.adjust("2 seconds");
					yield* engine.waitForConnection("failed");
				}
			}),
		failure: () =>
			Effect.sync(() => {
				const { failure } = engine.registry.get(engine.subscription.status);
				return failure._tag === "Some" ? String(failure.value) : "none";
			}),
		refresh: () =>
			Effect.sync(() => {
				story.tell("the query is refreshed, as Retry on its failure does");
				const seen: string[] = [];
				const stop = engine.registry.subscribe(engine.subscription.status, (status) => seen.push(status.connection));
				engine.registry.refresh(engine.subscription.connection);
				stop();
				return seen;
			}),
		restore: () =>
			Effect.gen(function* () {
				story.tell("the server and transport become available again");
				engine.state.dropped = yield* Deferred.make<never, RpcClientError>();
				engine.state.mode = "online";
			}),
		resume: () => {
			story.tell("the app resumes while the retry is sleeping");
			engine.registry.update(engine.resume, (count) => count + 1);
			return engine.waitForConnection("live");
		},
		resumeSettled: () =>
			Effect.sync(() => {
				story.tell("the app resumes, as the browser coming online or the page becoming visible does");
				engine.registry.update(engine.resume, (count) => count + 1);
			}),
		retryIntervals: () => Effect.sync(() => engine.attempts.slice(1).map((at, index) => at - (engine.attempts[index] ?? at))),
		secondsPass: (seconds: number) => {
			story.tell(`${seconds} seconds pass with the page open`);
			return TestClock.adjust(`${seconds} seconds`);
		},
	}),
});
