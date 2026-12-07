import { Effect, Schema } from "effect";
import { RailwayGraphql } from "#railway/Graphql.ts";
import type { AutoUpdateWindow, PostgresBackupKind } from "#railway/postgresSchedules.ts";

const AutoUpdateWindowSchema = Schema.Struct({ day: Schema.Number, endHour: Schema.Number, startHour: Schema.Number });
const AutoUpdatesSchema = Schema.Struct({ schedule: Schema.Array(AutoUpdateWindowSchema), type: Schema.String });
const BackupScheduleSchema = Schema.Struct({
	createdAt: Schema.String,
	cron: Schema.String,
	id: Schema.String,
	kind: Schema.Literals(["DAILY", "WEEKLY", "MONTHLY"]),
	name: Schema.String,
	retentionSeconds: Schema.NullOr(Schema.Number),
});
const EnvironmentConfigSchema = Schema.Struct({
	services: Schema.optionalKey(
		Schema.Record(
			Schema.String,
			Schema.Struct({ source: Schema.optionalKey(Schema.Struct({ autoUpdates: Schema.optionalKey(AutoUpdatesSchema) })) }),
		),
	),
});
const EnvironmentSchema = Schema.Struct({
	environment: Schema.Struct({ config: Schema.Union([Schema.fromJsonString(EnvironmentConfigSchema), EnvironmentConfigSchema]) }),
});
const BackupSchedulesSchema = Schema.Struct({ volumeInstanceBackupScheduleList: Schema.Array(BackupScheduleSchema) });

export const scheduleRequests = {
	readAutoUpdates: Effect.fn("RailwaySchedules.readAutoUpdates")(function* (environmentId: string, serviceId: string) {
		const railway = yield* RailwayGraphql;
		const data = yield* railway.request("query EnvironmentConfig($id: String!) { environment(id: $id) { config } }", { id: environmentId });
		const { environment } = yield* Schema.decodeUnknownEffect(EnvironmentSchema)(data);
		return environment.config.services?.[serviceId]?.source?.autoUpdates;
	}),
	readBackupSchedules: Effect.fn("RailwaySchedules.readBackupSchedules")(function* (volumeInstanceId: string) {
		const railway = yield* RailwayGraphql;
		const data = yield* railway.request(
			"query BackupSchedules($volumeInstanceId: String!) { volumeInstanceBackupScheduleList(volumeInstanceId: $volumeInstanceId) { id kind cron retentionSeconds name createdAt } }",
			{ volumeInstanceId },
		);
		return (yield* Schema.decodeUnknownEffect(BackupSchedulesSchema)(data)).volumeInstanceBackupScheduleList;
	}),
	updateAutoUpdateSchedule: Effect.fn("RailwaySchedules.updateAutoUpdateSchedule")(function* (
		environmentId: string,
		serviceId: string,
		schedule: readonly AutoUpdateWindow[],
	) {
		const railway = yield* RailwayGraphql;
		yield* railway.request(
			"mutation UpdateAutoUpdateSchedule($environmentId: String!, $serviceId: String!, $schedule: [AutoUpdateScheduleWindowInput!]!) { serviceInstanceAutoUpdateScheduleUpdate(environmentId: $environmentId, serviceId: $serviceId, schedule: $schedule) }",
			{ environmentId, schedule, serviceId },
		);
	}),
	updateBackupKinds: Effect.fn("RailwaySchedules.updateBackupKinds")(function* (volumeInstanceId: string, kinds: readonly PostgresBackupKind[]) {
		const railway = yield* RailwayGraphql;
		yield* railway.request(
			"mutation UpdateBackupKinds($volumeInstanceId: String!, $kinds: [VolumeInstanceBackupScheduleKind!]!) { volumeInstanceBackupScheduleUpdate(volumeInstanceId: $volumeInstanceId, kinds: $kinds) }",
			{ kinds, volumeInstanceId },
		);
	}),
};
