import * as PgClient from "@effect/sql-pg/PgClient";
import { Array, Cause, Data, Effect, Equal, Exit, Fiber, Formatter, Predicate, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { PostgresTestDatabase } from "#server/database.ts";
import { toldSteps } from "#server/statementGate.ts";
import { neighbours, type OrderStep, permutations } from "#server/statementOrders.ts";

export interface OrderOutcome<A, B> {
	readonly answers: readonly (A | string)[];
	readonly ending: B;
}

export class OnlyTogether extends Data.TaggedError("OnlyTogether")<{
	readonly apart: readonly OrderOutcome<unknown, unknown>[];
	readonly steps: readonly OrderStep[];
	readonly together: OrderOutcome<unknown, unknown>;
}> {
	override get message() {
		return [
			"Calls that ran at once ended as they never do one after the other.",
			`at once: ${Formatter.format(this.together)}`,
			...this.apart.map((outcome) => `one after the other: ${Formatter.format(outcome)}`),
			"This order of their statements led there:",
			...toldSteps(this.steps),
		].join("\n");
	}
}

function answerOf<A>(exit: Exit.Exit<A, unknown>): A | string {
	if (Exit.isSuccess(exit)) {
		return exit.value;
	}
	const error = Cause.squash(exit.cause);
	return Predicate.hasProperty(error, "_tag") && typeof error._tag === "string" ? error._tag : String(error);
}

const waitingQueries = Effect.map(
	readSql(Schema.Struct({ query: Schema.String }))`select query from pg_stat_activity
		where datname = current_database() and cardinality(pg_blocking_pids(pid)) > 0`,
	(rows) => rows.map(({ query }) => query),
);

export const everyOrder = Effect.fn("PostgresTest.everyOrder")(function* <TGiven, A, B, E, R, EGiven, RGiven, EEnding, REnding>(options: {
	readonly calls: readonly ((given: TGiven) => Effect.Effect<A, E, R>)[];
	readonly ending: (given: TGiven) => Effect.Effect<B, EEnding, REnding>;
	readonly given: Effect.Effect<TGiven, EGiven, RGiven>;
}) {
	const { statements, url } = yield* PostgresTestDatabase;
	const waiting = Effect.provideService(waitingQueries, SqlClient.SqlClient, yield* PgClient.makeClient({ url }));
	const calls = options.calls.map((run, index) => ({ index, run }));

	const oneAfterTheOther = Effect.fnUntraced(function* (order: readonly (typeof calls)[number][]) {
		const given = yield* options.given;
		const answers = yield* Effect.forEach(order, ({ index, run }) =>
			Effect.map(Effect.exit(run(given)), (exit) => ({ answer: answerOf(exit), index })),
		);
		return {
			answers: answers.toSorted((one, other) => one.index - other.index).map(({ answer }) => answer),
			ending: yield* options.ending(given),
		};
	});
	const atOnce = Effect.fnUntraced(function* (choices: readonly number[]) {
		const given = yield* options.given;
		const running = calls.map(({ run }) => Effect.map(Effect.exit(run(given)), answerOf));
		const { fibers, steps } = yield* statements.run(running, choices, waiting);
		if (steps.length === 0) {
			return yield* Effect.die(
				new Error(
					"everyOrder saw no statement of these calls. They need the database of the story's kit in this process, without another Statement.CurrentTransformer.",
				),
			);
		}
		return { outcome: { answers: yield* Fiber.joinAll(fibers), ending: yield* options.ending(given) }, steps };
	}, Effect.scoped);

	const apart = Array.dedupeWith(yield* Effect.forEach(permutations(calls), oneAfterTheOther), Equal.equals);
	const orders: (readonly number[])[] = [[]];
	for (let choices = orders.pop(); choices !== undefined; choices = orders.pop()) {
		const { outcome, steps } = yield* atOnce(choices);
		if (!apart.some((expected) => Equal.equals(expected, outcome))) {
			return yield* new OnlyTogether({ apart, steps, together: outcome });
		}
		orders.push(...neighbours(steps, choices.length));
	}
	return apart;
}, Effect.scoped);
