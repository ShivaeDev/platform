import { ConfigProvider, type Context, DateTime, Deferred, type Duration, Effect, Layer, Redacted, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { transact } from "@shivaedev/sql/transact.ts";
import { makePgBossTesting, type PgBossTesting, testRetryPolicy } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { defineQueue, RetryAt } from "#server/definition.ts";
import { JobsClientFactory } from "#server/JobsClientFactory.ts";
import { queueLayer } from "#server/queueLayer.ts";
import { pgBossLayer } from "#server/service.ts";
import { workerLayer } from "#server/workerLayer.ts";
import { installedPostgres, testDatabase } from "#test/postgres/layer.ts";

const Mail = defineQueue({ name: "mail", queue: { retryDelay: 60, retryLimit: 1 }, schema: Schema.Struct({ to: Schema.String }) });
const Reports = defineQueue({
	name: "reports",
	queue: { expireInSeconds: 900, retryDelay: 60, retryLimit: 1 },
	schema: Schema.Struct({ about: Schema.String }),
});

type MailKeys = Context.Service.Identifier<typeof Mail | typeof Reports>;

interface MailApp {
	readonly closed: Set<string>;
	readonly database: PostgresTestDatabase["Service"];
	readonly inbox: string[];
	mail: Context.Context<MailKeys> | undefined;
	readonly refusals: Map<string, number>;
	readonly reports: string[];
	readonly sql: SqlClient.SqlClient;
	testing: PgBossTesting | undefined;
	website: Context.Context<Context.Service.Identifier<typeof Mail>> | undefined;
	readonly writing: Deferred.Deferred<void>;
}

export const mailApp = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create(): Effect.fn.Return<MailApp, never, PostgresTestDatabase | SqlClient.SqlClient> {
		return {
			closed: new Set(),
			database: yield* PostgresTestDatabase,
			inbox: [],
			mail: undefined,
			refusals: new Map(),
			reports: [],
			sql: yield* SqlClient.SqlClient,
			testing: undefined,
			website: undefined,
			writing: yield* Deferred.make<void>(),
		};
	},
	inspect: ({ inbox, reports }) => ({ inbox, reports }),
	layer: installedPostgres,
	name: "an app whose worker sends mail and writes reports",
	runIf: testDatabase,
	stages: ["mailboxes", "app", "earlier"],
	verbs: (engine, story) => ({
		inbox: () => Effect.sync(() => engine.inbox),
		moveClock: (duration: Duration.Input) => {
			story.tell(`${String(duration)} pass on the story's clock`);
			return TestClock.adjust(duration);
		},
		reports: () => Effect.sync(() => engine.reports),
		sendMail: (to: string, startAfter = 0) => {
			story.tell(`the app sends mail to ${to} in a transaction of its own`);
			return Effect.suspend(() => transact(Mail.enqueue({ to }, { startAfter }).pipe(Effect.provideContext(running(engine.mail))))).pipe(
				Effect.provideService(SqlClient.SqlClient, engine.sql),
			);
		},
		sendMailFromWebsite: (to: string) => {
			story.tell(`the website sends mail to ${to} through its own client`);
			return Effect.suspend(() => Effect.provideContext(Mail.enqueue({ to }), running(engine.website)));
		},
		timePasses: (duration: Duration.Input) => {
			story.tell(`${String(duration)} pass for the app and its jobs`);
			return Effect.suspend(() => running(engine.testing).timePasses(duration));
		},
		told: () => Effect.sync(() => story.lines.at(-1)),
		untilIdle: () => {
			story.tell("the worker runs until it is idle");
			return Effect.suspend(() => running(engine.testing).runUntilIdle());
		},
		untilMailIsIdle: () => {
			story.tell("the worker runs until no mail is left");
			return Effect.suspend(() => running(engine.testing).runUntilIdle([Mail]));
		},
	}),
});

function running<A>(started: A | undefined): A {
	if (started === undefined) {
		throw new Error("The story started no such app");
	}
	return started;
}

const delivers = Effect.fnUntraced(function* (engine: MailApp, to: string) {
	if (engine.closed.delete(to)) {
		return yield* new RetryAt({ at: DateTime.add(yield* DateTime.now, { days: 1 }), reason: `${to}'s post office is closed` });
	}
	const left = engine.refusals.get(to) ?? 0;
	engine.refusals.set(to, left - 1);
	return yield* left > 0 ? Effect.fail(new Error(`${to}'s mailbox is full`)) : Effect.sync(() => engine.inbox.push(to));
});

// The first attempt never comes back, like a provider that stopped answering.
function writes(engine: MailApp, about: string) {
	return Effect.flatMap(Deferred.succeed(engine.writing, undefined), (first) =>
		first ? Effect.never : Effect.sync(() => engine.reports.push(about)),
	);
}

export function appRunning(time: "the story's clock" | "real time", retries: "after their delay" | "at once" = "at once") {
	return mailApp.trait("app", `the app and its worker run on ${time} and retry ${retries}`, function* (engine) {
		const clock = yield* TestClock.testClockWith(Effect.succeed);
		const testing = makePgBossTesting({
			...(retries === "at once" ? { retryPolicy: testRetryPolicy } : {}),
			...(time === "real time" ? {} : { clock }),
		});
		const jobs = [Mail.handle(({ to }) => delivers(engine, to)), Reports.handle(({ about }) => writes(engine, about))];
		const context = yield* Layer.build(
			workerLayer(jobs).pipe(
				Layer.provideMerge(queueLayer(jobs)),
				Layer.provide(pgBossLayer()),
				Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "DATABASE_URL": Redacted.value(engine.database.url) } }))),
				Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)),
			),
		);
		engine.testing = testing;
		engine.mail = context;
	});
}

export const websiteRunning = mailApp.trait("app", "a website with a jobs client of its own sends mail too", function* (engine) {
	const context = yield* Layer.build(
		queueLayer([Mail.handle(() => Effect.never)]).pipe(Layer.provide(pgBossLayer({ connectionString: engine.database.url }))),
	);
	engine.website = context;
});

export function mailboxFull(who: string, attempts: number) {
	return mailApp.trait("mailboxes", `${who}'s mailbox is full for ${attempts} attempts`, (engine) =>
		Effect.sync(() => engine.refusals.set(who, attempts)),
	);
}

export function postOfficeClosed(who: string) {
	return mailApp.trait("mailboxes", `${who}'s post office is closed today, so the worker puts the mail off until tomorrow`, (engine) =>
		Effect.sync(() => engine.closed.add(who)),
	);
}

export function mailFailedEarlier(who: string) {
	return mailApp.trait("earlier", `mail to ${who} has already failed`, function* (engine) {
		yield* Effect.provideContext(Mail.enqueue({ to: who }), running(engine.mail));
		yield* Effect.flip(running(engine.testing).runUntilIdle());
	});
}

export function reportStuck(about: string) {
	return mailApp.trait("earlier", `the worker is stuck on the report about ${about}`, function* (engine) {
		yield* Effect.provideContext(Reports.enqueue({ about }), running(engine.mail));
		yield* Deferred.await(engine.writing);
	});
}
