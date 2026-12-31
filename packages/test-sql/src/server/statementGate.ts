import { Clock, Data, Deferred, Duration, Effect, type Fiber, Latch, Option } from "effect";
import type { Statement } from "effect/sql";
import type { OrderStep } from "#server/statementOrders.ts";

const POLL = Duration.millis(2);
const PATIENCE = Duration.seconds(5);

interface GatedCall {
	done: boolean;
	readonly held: { readonly go: Deferred.Deferred<void>; readonly text: string }[];
	readonly tag: string;
}

export function toldSteps(steps: readonly OrderStep[]) {
	return steps.map(({ call, text }) => `  call ${call + 1}: ${text}`);
}

export class CallStuck extends Data.TaggedError("CallStuck")<{ readonly calls: readonly number[]; readonly steps: readonly OrderStep[] }> {
	override get message() {
		return [
			`For ${Duration.format(PATIENCE)}, call ${this.calls.map((call) => call + 1).join(" and ")} neither ended nor sent a statement nor waited for a PostgreSQL lock.`,
			"The statements so far:",
			...toldSteps(this.steps),
		].join("\n");
	}
}

function isBusy({ done, held }: GatedCall) {
	return !done && held.length === 0;
}

// When every call waits for another one, PostgreSQL ends the deadlock and one goes on, so somebody has to be held.
function restWaits(calls: readonly GatedCall[], waiting: readonly string[]) {
	return calls.some(({ held }) => held.length > 0) && calls.filter(isBusy).every(({ tag }) => waiting.some((query) => query.startsWith(tag)));
}

// A call is known by its trace, which RPC and HTTP carry into the server that answers it. Statements of any other trace pass.
export const makeStatementGate = Effect.gen(function* () {
	const calls = new Map<string, GatedCall>();
	const moved = yield* Latch.make();
	const transformer: Statement.Transformer = (statement, sql, _fiber, span) => {
		const call = calls.get(span.traceId);
		if (call === undefined) {
			return Effect.succeed(statement);
		}
		return Effect.gen(function* () {
			const go = yield* Deferred.make<void>();
			call.held.push({ go, text: statement.compile()[0].replace(/\s+/gu, " ").trim() });
			yield* moved.open;
			yield* Deferred.await(go);
			return sql`${sql.literal(call.tag)} ${statement}`;
		});
	};

	const start = Effect.fnUntraced(
		function* <A, E, R>(tag: string, effect: Effect.Effect<A, E, R>) {
			const { traceId } = yield* Effect.currentSpan;
			const call: GatedCall = { done: false, held: [], tag };
			calls.set(traceId, call);
			const ended = Effect.suspend(() => {
				call.done = true;
				calls.delete(traceId);
				return moved.open;
			});
			return { call, fiber: yield* effect.pipe(Effect.ensuring(ended), Effect.forkScoped) };
		},
		Effect.withSpan("everyOrder.call", { root: true }),
	);

	const settled = Effect.fnUntraced(
		function* <E, R>(started: readonly GatedCall[], steps: readonly OrderStep[], waitingQueries: Effect.Effect<readonly string[], E, R>) {
			const settling = Effect.gen(function* () {
				while (started.some(isBusy)) {
					const signal = yield* Effect.timeoutOption(moved.await, POLL);
					yield* moved.close;
					if (Option.isNone(signal) && restWaits(started, yield* waitingQueries)) {
						return;
					}
				}
			});
			yield* Effect.timeoutOrElse(settling, {
				duration: PATIENCE,
				orElse: () => Effect.fail(new CallStuck({ calls: started.flatMap((call, index) => (isBusy(call) ? [index] : [])), steps })),
			});
		},
		Effect.provideService(Clock.Clock, Clock.Clock.defaultValue()),
	);

	const run = Effect.fnUntraced(function* <A, E, R, E2, R2>(
		effects: readonly Effect.Effect<A, E, R>[],
		choices: readonly number[],
		waitingQueries: Effect.Effect<readonly string[], E2, R2>,
	) {
		const started: GatedCall[] = [];
		const fibers: Fiber.Fiber<A, E>[] = [];
		const steps: OrderStep[] = [];
		for (const [index, effect] of effects.entries()) {
			const { call, fiber } = yield* start(`/* call ${index + 1} */`, effect);
			started.push(call);
			fibers.push(fiber);
			yield* settled(started, steps, waitingQueries);
		}
		const left = [...choices];
		while (true) {
			const ready = started.flatMap(({ held }, index) => (held.length > 0 ? [index] : []));
			const usual = ready.find((index) => index === steps.at(-1)?.call) ?? ready[0];
			if (usual === undefined) {
				return { fibers, steps };
			}
			const call = ready.length > 1 ? (left.shift() ?? usual) : usual;
			const statement = started[call]?.held.shift();
			if (statement === undefined) {
				return yield* Effect.die(new Error(`Call ${call + 1} sends other statements each time, so its orders cannot be tried one by one.`));
			}
			steps.push({ call, ready, text: statement.text });
			yield* Deferred.succeed(statement.go, undefined);
			yield* settled(started, steps, waitingQueries);
		}
	});
	return { run, transformer };
});

export type StatementGate = Effect.Success<typeof makeStatementGate>;
