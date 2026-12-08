import { ByteSize, Clock, DateTime, Deferred, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Receipt } from "#server/Receipt.ts";
import { auditQueue } from "#test/fixture.ts";
import { type HandledJob, type InboxState, inboxState, retentionOf, startHost } from "#test/host.ts";
import { configured, postgresLayer } from "#test/postgresLayer.ts";
import { collectTelemetry, privacyVerbs } from "#test/privacy.ts";
import { raceVerbs } from "#test/raceVerbs.ts";
import { type Delivery, deliver } from "#test/requests.ts";
import { resourceVerbs } from "#test/resourceVerbs.ts";
import { requestOutcomes, secretsSeenIn, spanNames } from "#test/telemetry.ts";

function testingOf(state: InboxState) {
	return state.testing === undefined ? Effect.die(new Error("The host has not started its jobs client")) : Effect.succeed(state.testing);
}

function receiptsTable(state: InboxState) {
	return SqlClient.SqlClient.use((sql) =>
		Effect.succeed(sql(state.receiptsSchema === undefined ? "webhook_receipts" : `${state.receiptsSchema}.webhook_receipts`)),
	);
}

function workersIdle(state: InboxState) {
	return Effect.flatMap(testingOf(state), (testing) => testing.waitForIdle).pipe(Effect.orDie);
}

function jobName({ issue, queue }: HandledJob) {
	return `${queue} for issue ${issue}`;
}

function receiptJobName(state: InboxState, id: string) {
	const job = state.handled.find((handled) => handled.id === id);
	return job === undefined ? "a job no worker handled" : jobName(job);
}

export const inbox = storyKit({
	after: { host: startHost },
	around: withIsolatedDatabase,
	clock: DateTime.makeUnsafe("2026-10-01T12:00:00Z"),
	*create() {
		return yield* inboxState(undefined);
	},
	inspect: ({ answers, handled }) => ({ answers, handled }),
	layer: postgresLayer,
	name: "webhook inbox",
	runIf: configured,
	stages: ["host", "inbox"],
	verbs: (state, story) => ({
		...privacyVerbs(state),
		...raceVerbs(state, story.tell),
		...resourceVerbs(state, story.tell),
		announcedLedgerChanges: () => Effect.map(Deferred.await(state.ledger.firstAnnouncement), () => [...state.ledger.announced]),
		answer: () => Effect.sync(() => state.answers.at(-1) ?? "no answer yet"),
		answers: () => Effect.sync(() => state.answers.toSorted()),
		deliver: (delivery: Delivery) => {
			story.tell(`github sends ${delivery}`);
			return deliver(state, delivery);
		},
		deliveryJobs: () => Effect.map(workersIdle(state), () => [...state.deliveries]),
		errorLogs: () => Effect.sync(() => state.logs.filter(({ level }) => level === "Error")),
		handledJobs: () => Effect.map(workersIdle(state), () => state.handled.map(jobName).toSorted()),
		registeredSchedules: () => Effect.flatMap(testingOf(state), (testing) => testing.schedules()).pipe(Effect.orDie),
		requestOutcomes: () => Effect.sync(() => requestOutcomes(state)),
		retentionRuns: () =>
			Effect.gen(function* () {
				story.tell("the receipt retention schedule comes due");
				const testing = yield* testingOf(state);
				yield* testing.trigger(retentionOf(state).schedule);
				yield* testing.waitForIdle;
			}).pipe(Effect.orDie),
		secretsSeenIn: () => Effect.sync(() => secretsSeenIn(state)),
		spanNames: () => Effect.sync(() => spanNames(state)),
		storedLedgerEntries: () =>
			SqlClient.SqlClient.use((sql) => sql<{ issue: number }>`select issue from webhook_ledger order by issue`).pipe(
				Effect.map((rows) => rows.map(({ issue }) => issue)),
			),
		storedReceiptCount: () =>
			Effect.gen(function* () {
				yield* workersIdle(state);
				const table = yield* receiptsTable(state);
				const [row] = yield* SqlClient.SqlClient.use((sql) => sql<{ count: number }>`select count(*)::int as count from ${table}`);
				return row?.count ?? 0;
			}),
		storedReceipts: () =>
			Effect.gen(function* () {
				yield* workersIdle(state);
				const table = yield* receiptsTable(state);
				const rows = yield* SqlClient.SqlClient.use((sql) => sql`select * from ${table} order by source, delivery_id`.withoutTransform).pipe(
					Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Receipt))),
				);
				return rows.map((row) => ({
					delivery: row.deliveryId,
					event: row.event,
					jobs: row.jobIds.map((id) => receiptJobName(state, id)).toSorted(),
					outcome: row.outcome,
					source: row.source,
				}));
			}),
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

export function delivered(delivery: Delivery) {
	return inbox.trait("inbox", `github has already sent ${delivery}`, (state) => deliver(state, delivery));
}

export const auditEnqueueFails = inbox.trait("inbox", "the next webhook-audit enqueue fails", (state) =>
	Effect.flatMap(testingOf(state), (testing) => testing.failNextSend(auditQueue)),
);

export const receiptsTableGone = inbox.trait("inbox", "the database can no longer find the webhook_receipts table", () =>
	SqlClient.SqlClient.use((sql) => sql`alter table webhook_receipts rename to webhook_receipts_gone`),
);

export const firstReceiptUpdateFails = inbox.trait("inbox", "the first copy to update its receipt fails", (state) => {
	state.firstReceiptUpdateFails = true;
});

export function senderOptIn(expiry: "future" | "past") {
	return inbox.trait("inbox", `the sender's opt-in expires in the ${expiry}`, function* () {
		const sql = yield* SqlClient.SqlClient;
		const now = yield* Clock.currentTimeMillis;
		yield* sql`create table webhook_senders (sender text primary key, allowed_until timestamptz not null)`;
		yield* sql`insert into webhook_senders values ('alice', to_timestamp(${now} / 1000.0) + ${expiry === "future" ? "1 day" : "-1 day"}::interval)`;
	});
}

export const senderPreferencesGone = inbox.trait("inbox", "the sender preferences table is unavailable", () =>
	SqlClient.SqlClient.use((sql) => sql`drop table webhook_senders`),
);

export const ledgerKept = inbox.trait("inbox", "the application keeps a ledger of issues, written through transact", () =>
	SqlClient.SqlClient.use((sql) => sql`create table webhook_ledger (issue integer primary key)`),
);

export const mappingWaitsForResource = inbox.trait("inbox", "the mapping must wait for a resource", (state) => {
	state.resources.blocked = true;
});

export const resourceReleaseWaits = inbox.trait("inbox", "the acquired resource waits for permission to finish releasing", (state) =>
	Effect.gen(function* () {
		state.resources.releaseBlocked = true;
		yield* Effect.addFinalizer(() => Deferred.succeed(state.resources.releasePermit, undefined));
	}),
);

export const mappingRefusesDelivery = inbox.trait("inbox", "the mapping refuses the delivery after acquiring a resource", (state) => {
	state.resources.refused = true;
});

export function receiptsInSchema(schema: string) {
	return inbox.trait("host", `receipts belong to schema ${schema}`, (state) => {
		state.receiptsSchema = schema;
	});
}

export function routeCapsBodies(bytes: number) {
	return inbox.trait("host", `the webhook route caps bodies at ${bytes} bytes, whatever the host allows`, (state) => {
		state.routeMaxBodySize = ByteSize.bytes(bytes);
	});
}

// Receipts are stamped with PostgreSQL's now(), so their ages are given against the database clock the retention cutoff reads.
export function receiptsReceived(receipts: ReadonlyArray<readonly [delivery: string, daysAgo: number]>) {
	return inbox.trait(
		"inbox",
		`the inbox holds ignored receipts ${receipts.map(([delivery, days]) => `${delivery} received ${days} days ago`).join(", ")}`,
		(state) =>
			Effect.gen(function* () {
				const sql = yield* SqlClient.SqlClient;
				const table = yield* receiptsTable(state);
				for (const [delivery, days] of receipts) {
					yield* sql`insert into ${table} (source, delivery_id, event, received_at, outcome, job_ids)
						values ('github', ${delivery}, 'ping', now() - ${days} * interval '1 day', 'ignored', array[]::text[])`;
				}
			}),
	);
}

export function receiptsBacklog(count: number, daysAgo: number) {
	return inbox.trait("inbox", `the inbox holds ${count} ignored receipts received ${daysAgo} days ago`, (state) =>
		Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			const table = yield* receiptsTable(state);
			yield* sql`insert into ${table} (source, delivery_id, event, received_at, outcome, job_ids)
				select 'github', 'backlog-' || n, 'ping', now() - ${daysAgo} * interval '1 day', 'ignored', array[]::text[]
				from generate_series(1, ${count}) as n`;
		}),
	);
}

export function receiptsAged(days: number) {
	return inbox.trait("inbox", `every stored receipt was received ${days} days ago`, (state) =>
		Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			const table = yield* receiptsTable(state);
			yield* sql`update ${table} set received_at = received_at - ${days} * interval '1 day'`;
		}),
	);
}
