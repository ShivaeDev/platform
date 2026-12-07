import { Effect, Fiber, Layer, Option, Redacted, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { type FakeHttpHold, type FakeHttpReply, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes } from "@shivaedev/test-story/server/watchedClock.ts";
import { RailwayGraphql } from "#railway/Graphql.ts";
import {
	type AutoUpdateWindow,
	applyPostgresSchedules,
	type BackupSchedule,
	checkPostgresSchedules,
	type PostgresBackupKind,
} from "#railway/postgresSchedules.ts";

const TOKEN = "railway-token";
const windows: AutoUpdateWindow[] = Array.from({ length: 7 }, (_, day) => ({ day, endHour: 24, startHour: 0 }));
const kinds: PostgresBackupKind[] = ["DAILY", "WEEKLY", "MONTHLY"];
const GraphqlCall = Schema.fromJsonString(Schema.Struct({ query: Schema.String, variables: Schema.Record(Schema.String, Schema.Unknown) }));
const KindsVariable = Schema.Struct({ kinds: Schema.Array(Schema.Literals(kinds)) });
const ScheduleVariable = Schema.Struct({
	schedule: Schema.Array(Schema.Struct({ day: Schema.Number, endHour: Schema.Number, startHour: Schema.Number })),
});

function schedules(): BackupSchedule[] {
	return kinds.map((kind) => ({ createdAt: "2026-01-01T00:00:00Z", cron: "0 0 * * *", id: kind, kind, name: kind, retentionSeconds: 604_800 }));
}

interface Railway {
	autoUpdates: { schedule: readonly AutoUpdateWindow[]; type: string } | undefined;
	backupSchedules: BackupSchedule[];
	changes: string[];
	refusal: FakeHttpReply | undefined;
}

function answer(railway: Railway, query: string, variables: Record<string, unknown>): unknown {
	if (query.startsWith("query EnvironmentConfig")) {
		const services = railway.autoUpdates === undefined ? {} : { "service-1": { source: { autoUpdates: railway.autoUpdates } } };
		return { environment: { config: JSON.stringify({ services }) } };
	}
	if (query.startsWith("query BackupSchedules")) {
		return { volumeInstanceBackupScheduleList: railway.backupSchedules };
	}
	if (query.startsWith("mutation UpdateBackupKinds")) {
		const { kinds: kindsToSet } = Schema.decodeUnknownSync(KindsVariable)(variables);
		railway.changes.push(`backup kinds: ${kindsToSet.join(",")}`);
		const existing = new Map(railway.backupSchedules.map((schedule) => [schedule.kind, schedule]));
		railway.backupSchedules = schedules()
			.filter(({ kind }) => kindsToSet.includes(kind))
			.map((schedule) => existing.get(schedule.kind) ?? schedule);
		return { volumeInstanceBackupScheduleUpdate: true };
	}
	railway.changes.push("auto-update windows");
	railway.autoUpdates = { schedule: Schema.decodeUnknownSync(ScheduleVariable)(variables).schedule, type: "minor" };
	return { serviceInstanceAutoUpdateScheduleUpdate: true };
}

export const postgresSchedules = storyKit({
	clock: "test",
	*create() {
		const railway: Railway = { autoUpdates: { schedule: windows, type: "minor" }, backupSchedules: schedules(), changes: [], refusal: undefined };
		const server = yield* fakeHttpService({
			routes: {
				graphql: {
					method: "POST",
					path: "/graphql/v2",
					reply: (request) => {
						if (request.headers.authorization !== `Bearer ${TOKEN}`) {
							return { body: { errors: [{ message: "Not Authorized" }] }, status: 401 };
						}
						const { query, variables } = Schema.decodeUnknownSync(GraphqlCall)(request.body.toString());
						return railway.refusal ?? { body: { data: answer(railway, query, variables) } };
					},
				},
			},
		});
		const layer = RailwayGraphql.layer({ endpoint: `${server.url}/graphql/v2`, token: Redacted.make(TOKEN) }).pipe(
			Layer.provide(FetchHttpClient.layer),
		);
		const context = yield* Layer.build(layer);
		return { context, railway, server, silence: { hold: Option.none<FakeHttpHold>() } };
	},
	name: "Railway Postgres schedules",
	stages: ["Railway schedule read-back"],
	verbs: ({ context, railway, server, silence }, story) => {
		const target = { environmentId: "environment-1", serviceId: "service-1", volumeInstanceId: "volume-instance-1" };
		const declaration = { autoUpdates: { schedule: windows, type: "minor" as const }, backupKinds: kinds };
		let pending: Fiber.Fiber<unknown, unknown> | undefined;
		function check() {
			story.tell("check the declared Railway schedules");
			return checkPostgresSchedules(target, declaration).pipe(Effect.provide(context));
		}
		return {
			apply: () => {
				story.tell("apply the declared Railway schedules");
				return applyPostgresSchedules(target, declaration).pipe(Effect.provide(context));
			},
			changes: () => Effect.sync(() => [...railway.changes]),
			check,
			checkRefused: () =>
				check().pipe(
					Effect.flip,
					Effect.map(({ message }) => message),
				),
			railwayGoesSilent: () =>
				Effect.gen(function* () {
					story.tell("Railway receives the next GraphQL request and never answers it");
					silence.hold = Option.some(yield* server.hold("graphql", { once: true }));
				}),
			requestTimeoutPasses: () =>
				Effect.gen(function* () {
					if (pending === undefined || Option.isNone(silence.hold)) {
						return yield* Effect.die("Silence Railway and start a check before its timeout passes");
					}
					yield* silence.hold.value.waiting;
					story.tell("thirty seconds pass without an answer");
					return yield* passes("30 seconds", Fiber.join(pending).pipe(Effect.flip, Effect.map(String)));
				}),
			startCheck: () =>
				Effect.gen(function* () {
					pending = yield* check().pipe(Effect.forkScoped);
				}),
		};
	},
});

export const missingWeekly = postgresSchedules.trait("Railway schedule read-back", "Railway has no weekly backup schedule", ({ railway }) => {
	railway.backupSchedules.splice(1, 1);
});
export const differentAutoUpdateWindow = postgresSchedules.trait(
	"Railway schedule read-back",
	"Railway has a different auto-update window",
	({ railway }) => {
		railway.autoUpdates = { schedule: [{ day: 0, endHour: 12, startHour: 0 }], type: "minor" };
	},
);
export const differentRetention = postgresSchedules.trait(
	"Railway schedule read-back",
	"Railway reports a different backup retention",
	({ railway }) => {
		railway.backupSchedules = railway.backupSchedules.map((schedule) =>
			schedule.kind === "DAILY" ? { ...schedule, retentionSeconds: 86_400 } : schedule,
		);
	},
);
export const missingAutoUpdateReadBack = postgresSchedules.trait(
	"Railway schedule read-back",
	"environment config has no service source autoUpdates read-back",
	({ railway }) => {
		railway.autoUpdates = undefined;
	},
);
export const graphqlErrors = postgresSchedules.trait("Railway schedule read-back", "Railway answers with GraphQL errors", ({ railway }) => {
	railway.refusal = { body: { data: null, errors: [{ message: "Volume instance not found" }] } };
});
export const railwayUnavailable = postgresSchedules.trait("Railway schedule read-back", "Railway's API answers HTTP 503", ({ railway }) => {
	railway.refusal = { body: "upstream unavailable", status: 503 };
});
export const graphqlErrorsWithStatus = postgresSchedules.trait(
	"Railway schedule read-back",
	"Railway refuses with HTTP 400 and GraphQL errors",
	({ railway }) => {
		railway.refusal = { body: { errors: [{ message: "Volume instance not found" }] }, status: 400 };
	},
);
