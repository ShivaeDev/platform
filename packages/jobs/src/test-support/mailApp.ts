import { ConfigProvider, Context, DateTime, Deferred, type Duration, Effect, Layer, Redacted, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { transact } from "@shivaedev/sql/transact.ts";
import { makePgBossTesting, type PgBossTesting, testRetryPolicy } from "@shivaedev/test-kits/jobs/testing.ts";
import type { FailedJob } from "@shivaedev/test-kits/jobs/testingIdle.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { defineQueue, RetryAt } from "#server/definition.ts";
import { JobsClientFactory } from "#server/JobsClientFactory.ts";
import { makePgBoss, type PgBossService, pgBossLayer } from "#server/service.ts";
import { installedPostgres, testDatabase } from "#test/postgres/layer.ts";

const Jobs = makePgBoss("@test/MailJobs");
const Mail = defineQueue({ name: "mail", queue: { retryDelay: 60, retryLimit: 1 }, schema: Schema.Struct({ to: Schema.String }) });
const Reports = defineQueue({
	name: "reports",
	queue: { expireInSeconds: 900, retryDelay: 60, retryLimit: 1 },
	schema: Schema.Struct({ about: Schema.String }),
});

interface MailApp {
	readonly closed: Set<string>;
	readonly database: PostgresTestDatabase["Service"];
	failed: readonly Omit<FailedJob, "id">[];
	readonly inbox: string[];
	jobs: PgBossService | undefined;
	readonly refusals: Map<string, number>;
	readonly reports: string[];
	readonly sql: SqlClient.SqlClient;
	testing: PgBossTesting | undefined;
	website: PgBossService | undefined;
	readonly writing: Deferred.Deferred<void>;
}

export const mailApp = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create(): Effect.fn.Return<MailApp, never, PostgresTestDatabase | SqlClient.SqlClient> {
		return {
			closed: new Set(),
			database: yield* PostgresTestDatabase,
			failed: [],
			inbox: [],
			jobs: undefined,
			refusals: new Map(),
			reports: [],
			sql: yield* SqlClient.SqlClient,
			testing: undefined,
			website: undefined,
			writing: yield* Deferred.make<void>(),
		};
	},
	inspect: ({ failed, inbox, reports }) => ({ failed, inbox, reports }),
	layer: installedPostgres,
	name: "an app whose worker sends mail and writes reports",
	runIf: testDatabase,
	stages: ["mailboxes", "app", "earlier"],
	verbs: (engine, story) => ({
		failed: () => Effect.sync(() => engine.failed),
		inbox: () => Effect.sync(() => engine.inbox),
		moveClock: (duration: Duration.Input) => {
			story.tell(`${String(duration)} pass on the story's clock`);
			return TestClock.adjust(duration);
		},
		reports: () => Effect.sync(() => engine.reports),
		sendMail: (to: string, startAfter = 0) => {
			story.tell(`the app sends mail to ${to} in a transaction of its own`);
			return Effect.suspend(() => transact(running(engine.jobs).enqueue(Mail, { to }, { startAfter }))).pipe(
				Effect.provideService(SqlClient.SqlClient, engine.sql),
			);
		},
		sendMailFromWebsite: (to: string) => {
			story.tell(`the website sends mail to ${to} through its own client`);
			return Effect.suspend(() => running(engine.website).enqueue(Mail, { to }));
		},
		timePasses: (duration: Duration.Input) => {
			story.tell(`${String(duration)} pass for the app and its jobs`);
			return Effect.suspend(() => running(engine.testing).timePasses(duration));
		},
		told: () => Effect.sync(() => story.lines.at(-1)),
		untilIdle: () => {
			story.tell("the worker runs until it is idle");
			return runs(engine);
		},
		untilMailIsIdle: () => {
			story.tell("the worker runs until no mail is left");
			return runs(engine, [Mail]);
		},
	}),
});

function running<A>(started: A | undefined): A {
	if (started === undefined) {
		throw new Error("The story started no such app");
	}
	return started;
}

const runs = Effect.fnUntraced(function* (engine: MailApp, queues?: readonly { readonly name: string }[]) {
	const failed = yield* running(engine.testing).runUntilIdle(queues);
	engine.failed = failed.map(({ failure, queue, state }) => ({ failure, queue, state }));
});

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
		const context = yield* Layer.build(
			Jobs.layer({
				jobs: [Mail.handle(({ to }) => delivers(engine, to)), Reports.handle(({ about }) => writes(engine, about))],
			}).pipe(
				Layer.provide(pgBossLayer()),
				Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "DATABASE_URL": Redacted.value(engine.database.url) } }))),
				Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)),
			),
		);
		engine.testing = testing;
		engine.jobs = Context.get(context, Jobs);
	});
}

export const websiteRunning = mailApp.trait("app", "a website with a jobs client of its own sends mail too", function* (engine) {
	const context = yield* Layer.build(Jobs.layer({ jobs: [Mail] }).pipe(Layer.provide(pgBossLayer({ connectionString: engine.database.url }))));
	engine.website = Context.get(context, Jobs);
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
		yield* running(engine.jobs).enqueue(Mail, { to: who });
		yield* runs(engine);
	});
}

export function reportStuck(about: string) {
	return mailApp.trait("earlier", `the worker is stuck on the report about ${about}`, function* (engine) {
		yield* running(engine.jobs).enqueue(Reports, { about });
		yield* Deferred.await(engine.writing);
	});
}
