import { DateTime, Deferred, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { rateLimitWindows } from "@shivaedev/rate-limit/rateLimitWindows.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import createReceipts from "#server/migrations/0001_create_receipts.ts";
import { inReceiptsSchema } from "#server/WebhookReceiptsSchema.ts";
import { webhookReceipts } from "#server/webhookReceipts.ts";
import { type Delivery, deliver } from "#test/deliver.ts";
import { auditQueue, issueQueue } from "#test/fixture.ts";
import { hostStart, type InboxState, inboxState, loggedLines, retention, startHost } from "#test/host.ts";
import { postgresLayer, testDatabase } from "#test/postgresLayer.ts";
import { raceVerbs } from "#test/raceVerbs.ts";
import { collectTelemetry, exportedTelemetry, failedRequests, secretsSeenIn } from "#test/telemetry.ts";

const storedQueues = [auditQueue, issueQueue].map(({ name }) => defineQueue({ name, schema: Schema.Record(Schema.String, Schema.Unknown) }));

interface StoredReceipt {
	readonly "delivery_id": string;
	readonly event: string;
	readonly "job_ids": readonly string[];
	readonly outcome: string;
	readonly "received_at": Date;
	readonly source: string;
}

function testingOf(state: InboxState) {
	return state.testing === undefined ? Effect.die(new Error("The host has not started its jobs client")) : Effect.succeed(state.testing);
}

function receiptsTable(state: InboxState) {
	return SqlClient.SqlClient.use((sql) => Effect.succeed(sql(inReceiptsSchema(state.receiptsSchema, "webhook_receipts"))));
}

function workersIdle(state: InboxState) {
	return Effect.flatMap(testingOf(state), (testing) => testing.runUntilIdle()).pipe(Effect.orDie);
}

function jobName(state: InboxState, id: string) {
	const jobs = state.handled.filter((handled) => handled.id === id).map(({ issue, queue }) => `${queue} for issue ${issue}`);
	return jobs.length === 0 ? ["a job no worker handled"] : jobs;
}

function errorLogs(state: InboxState) {
	return loggedLines(state).filter(({ level }) => level === "Error");
}

export const inbox = storyKit({
	after: { host: (state: InboxState) => (state.startsAtOnce ? startHost(state) : Effect.void) },
	around: withIsolatedDatabase,
	clock: DateTime.makeUnsafe("2026-10-01T12:00:00Z"),
	*create() {
		return yield* inboxState();
	},
	inspect: ({ answers, handled }) => ({ answers, handled }),
	layer: postgresLayer,
	name: "webhook inbox",
	runIf: testDatabase,
	stages: ["host", "inbox"],
	verbs: (state, story) => ({
		...raceVerbs(state, story.tell),
		announcedLedgerChanges: () => Effect.map(Deferred.await(state.ledger.firstAnnouncement), () => [...state.ledger.announced]),
		anOlderReleaseCreatesReceipts: () => {
			story.tell("the receipts table is created as the first release created it, without a record of its migrations");
			return Effect.gen(function* () {
				const sql = yield* SqlClient.SqlClient;
				yield* sql`create schema ${sql(state.receiptsSchema ?? "public")}`;
				yield* createReceipts(state.receiptsSchema);
			});
		},
		answers: () => Effect.sync(() => state.answers.toSorted()),
		appliesReceipts: () => {
			story.tell("the deployment applies the webhook receipts component");
			return webhookReceipts({ schema: state.receiptsSchema }).apply;
		},
		deliver: (delivery: Delivery) => {
			story.tell(`github sends ${delivery}`);
			return deliver(state, delivery);
		},
		exportedTelemetry: () => exportedTelemetry(state),
		failedRequests: () => Effect.sync(() => failedRequests(state)),
		// What the host logged while it answered this one delivery. Several deliveries of a story can have the same id.
		failureOf: Effect.fn("InboxStory.failureOf")(function* (delivery: Delivery) {
			story.tell(`github sends ${delivery}`);
			const before = errorLogs(state).length;
			const answer = yield* deliver(state, delivery);
			const lines = errorLogs(state).slice(before);
			return {
				answer,
				logged: lines.map(({ annotations, cause }) => {
					const tag = String(annotations.errorTag);
					return String(cause).includes(tag) ? tag : `${tag}, caused by ${String(cause)}`;
				}),
				named: lines.map(({ annotations }) => `${annotations["webhook.source"]} ${annotations["webhook.delivery"]}`),
			};
		}),
		handledJobs: () => Effect.map(workersIdle(state), () => state.handled.map(({ issue, queue }) => `${queue} for issue ${issue}`).toSorted()),
		hostStarts: () => {
			story.tell("the application starts its host with the webhook route");
			return hostStart(state);
		},
		losesTheReceiptsTable: () => {
			story.tell("the database can no longer find the webhook_receipts table");
			return SqlClient.SqlClient.use((sql) => sql`alter table webhook_receipts rename to webhook_receipts_gone`);
		},
		nextAuditEnqueueFails: () => {
			story.tell("the next webhook-audit enqueue fails");
			return Effect.flatMap(testingOf(state), (testing) => testing.failNextSend(auditQueue));
		},
		resourceLifecycle: () => Effect.sync(() => state.resourceLifecycle.splice(0)),
		retentionRuns: () =>
			Effect.gen(function* () {
				story.tell("the receipt retention schedule comes due");
				const testing = yield* testingOf(state);
				yield* testing.trigger(retention.schedule);
				yield* testing.runUntilIdle();
			}).pipe(Effect.orDie),
		secretsSeenIn: () => Effect.map(exportedTelemetry(state), () => secretsSeenIn(state)),
		stored: Effect.fn("InboxStory.stored")(function* () {
			yield* workersIdle(state);
			const testing = yield* testingOf(state);
			const jobs = yield* Effect.forEach(storedQueues, (queue) => testing.jobs(queue));
			const table = yield* receiptsTable(state);
			const receipts = yield* SqlClient.SqlClient.use((sql) => sql<StoredReceipt>`select * from ${table} order by delivery_id`.withoutTransform);
			return {
				jobs: jobs.flat().map(({ data, name }) => ({ data, name })),
				receipts: receipts.map((receipt) => ({ ...receipt, "job_ids": receipt.job_ids.flatMap((id) => jobName(state, id)) })),
			};
		}),
		storedLedgerEntries: () =>
			SqlClient.SqlClient.use((sql) => sql<{ issue: number }>`select issue from webhook_ledger order by issue`).pipe(
				Effect.map((rows) => rows.map(({ issue }) => issue)),
			),
		storedReceiptTables: () =>
			SqlClient.SqlClient.use((sql) =>
				sql<{ name: string }>`select n.nspname || '.' || c.relname as name from pg_class c
				join pg_namespace n on n.oid = c.relnamespace
				where c.relname in ('webhook_receipts', 'webhook_receipts_migrations') order by name`.pipe(
					Effect.map((rows) => rows.map(({ name }) => name)),
				),
			),
	}),
});

export const telemetryCollector = inbox.trait("host", "an OTLP collector receives exported host telemetry", collectTelemetry);

export const signingKeyMissing = inbox.trait("host", "no webhook signing key is configured, and the host has not started", (state) => {
	state.signingKey = undefined;
	state.startsAtOnce = false;
});

export function hostInCheckMode(schema: string) {
	return inbox.trait(
		"host",
		`the host only checks its migrations at startup, its receipts belong to schema ${schema}, and the database has the jobs schema, the rate limits and another application's receipts`,
		function* (state) {
			state.migrated = true;
			state.receiptsSchema = schema;
			state.startsAtOnce = false;
			yield* pgBossSchema().apply;
			yield* rateLimitWindows.apply;
			yield* webhookReceipts().apply;
		},
	);
}

export function receiptsInSchema(schema: string) {
	return inbox.trait("host", `receipts belong to schema ${schema}`, (state) => {
		state.receiptsSchema = schema;
	});
}

export const firstReceiptUpdateFails = inbox.trait("inbox", "the first copy to update its receipt fails", (state) => {
	state.firstReceiptUpdateFails = true;
});

export const ledgerKept = inbox.trait("inbox", "the application keeps a ledger of issues, written through transact", () =>
	SqlClient.SqlClient.use((sql) => sql`create table webhook_ledger (issue integer primary key)`),
);

// Receipts are stamped with PostgreSQL's now(), so their ages are given against the database clock the retention cutoff reads.
export function monthsOfReceipts(backlog: number) {
	return inbox.trait(
		"inbox",
		`the signed issue 42 delivery and ${backlog} pings were received 31 days ago, and the ping recent-1 was received 29 days ago`,
		(state) =>
			Effect.gen(function* () {
				yield* deliver(state, "the signed issue 42 delivery");
				const sql = yield* SqlClient.SqlClient;
				const table = yield* receiptsTable(state);
				yield* sql`update ${table} set received_at = received_at - interval '31 days'`;
				yield* sql`insert into ${table} (source, delivery_id, event, received_at, outcome, job_ids)
					select 'github', 'ping-' || n, 'ping', now() - interval '31 days', 'ignored', array[]::text[] from generate_series(1, ${backlog}) as n
					union all select 'github', 'recent-1', 'ping', now() - interval '29 days', 'ignored', array[]::text[]`;
			}),
	);
}
