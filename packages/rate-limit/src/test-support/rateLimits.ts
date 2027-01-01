import { Data, Duration, Effect, Layer } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Migrator, SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresLayer } from "@shivaedev/sql/postgresLayer.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { everyOrder } from "@shivaedev/test-sql/server/everyOrder.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { forgetAttempts, type RateLimitOptions, rateLimit } from "#rateLimit.ts";
import { rateLimitWindows } from "#rateLimitWindows.ts";

const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");
const TWICE_A_MINUTE = { key: "notes:alice", per: 2, window: "1 minute" } as const;

class WrongPassword extends Data.TaggedError("WrongPassword") {}

const database = makePostgresTestLayer({
	...clientOptions({ url: testDatabase.url }),
	maxConnections: 3,
	migrations: { components: [rateLimitWindows], loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
});

function attempt(policy: Partial<RateLimitOptions> = {}) {
	return rateLimit({ ...TWICE_A_MINUTE, ...policy }).pipe(
		Effect.as("admitted"),
		Effect.catchTags({
			"SqlError": ({ isRetryable }) => Effect.succeed({ isRetryable, refusal: "SqlError" }),
			"TooManyRequests": ({ _tag, key, retryAt }) => Effect.succeed({ key, refusal: _tag, retryAt }),
		}),
		Effect.catchDefect((defect) => Effect.succeed(String(defect))),
	);
}

function refusal<E extends { readonly _tag: string }>(operation: Effect.Effect<never, E, SqlClient.SqlClient | Reactivity.Reactivity>) {
	return Effect.flip(operation).pipe(
		Effect.map(({ _tag }) => _tag),
		Effect.catchDefect((defect) => Effect.succeed(String(defect))),
		Effect.provide(Reactivity.layer),
	);
}

export const rateLimits = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const { url } = yield* PostgresTestDatabase;
		const otherServer = yield* Layer.build(postgresLayer(url, clientOptions({ maxConnections: 2 })));
		return { otherServer, sql: yield* SqlClient.SqlClient };
	},
	layer: database,
	name: "rate limits",
	runIf: testDatabase,
	stages: [],
	verbs: ({ otherServer, sql }, story) => {
		const keptKeys = Effect.map(sql<{ key: string }>`select key from rate_limit_windows order by key`, (rows) => rows.map(({ key }) => key));
		return {
			attempt,
			attemptsLeft: () => Effect.map(rateLimit(TWICE_A_MINUTE), ({ left }) => left),
			attemptsWithWrongPassword: (order: "before the transaction" | "inside the transaction") => {
				story.tell(`alice tries a wrong password, which is counted ${order}`);
				const wrong = Effect.andThen(sql`select 1`, new WrongPassword());
				const count = rateLimit(TWICE_A_MINUTE);
				return refusal(order === "inside the transaction" ? transact(Effect.andThen(count, wrong)) : Effect.andThen(count, transact(wrong)));
			},
			forgets: (key: string) => {
				story.tell(`the attempts on ${key} are forgotten`);
				return forgetAttempts(key);
			},
			keptKeys: () => keptKeys,

			raceForLastCall: () => {
				story.tell("two servers want the last call at the same time");
				return everyOrder({
					calls: [() => attempt(), () => Effect.provideContext(attempt(), otherServer)],
					ending: () => keptKeys,
					given: Effect.andThen(forgetAttempts(TWICE_A_MINUTE.key), attempt()),
				}).pipe(Effect.map((outcomes) => outcomes.map(({ answers }) => answers)));
			},
			secondAttemptWithin: Effect.fnUntraced(function* (window: Duration.Input) {
				const policy = { key: `notes:alice:${Duration.toMillis(window)}`, per: 1, window };
				yield* rateLimit(policy);
				return (yield* Effect.flip(rateLimit(policy))).message;
			}),
			secondsPass: (seconds: number) => {
				story.tell(`${seconds} seconds pass`);
				return TestClock.adjust(Duration.seconds(seconds));
			},
			tableIsGone: () => {
				story.tell("the table is gone");
				return sql`drop table rate_limit_windows`;
			},
		};
	},
});
