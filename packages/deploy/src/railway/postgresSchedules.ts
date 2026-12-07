import { Effect } from "effect";
import { scheduleRequests } from "#railway/scheduleRequests.ts";

export type PostgresBackupKind = "DAILY" | "WEEKLY" | "MONTHLY";

export interface AutoUpdateWindow {
	day: number;
	endHour: number;
	startHour: number;
}

export interface PostgresScheduleDeclaration {
	autoUpdates: {
		type: "minor";
		schedule: readonly AutoUpdateWindow[];
	};
	backupKinds: readonly PostgresBackupKind[];
}

export interface BackupSchedule {
	createdAt: string;
	cron: string;
	id: string;
	kind: PostgresBackupKind;
	name: string;
	retentionSeconds: number | null;
}

export interface PostgresScheduleTarget {
	environmentId: string;
	serviceId: string;
	volumeInstanceId: string;
}

export interface PostgresScheduleReport {
	autoUpdates: { status: "match" | "mismatch" | "unknown"; actual?: { type: string; schedule: readonly AutoUpdateWindow[] } };
	backupKinds: { missing: readonly PostgresBackupKind[]; schedules: readonly BackupSchedule[] };
	changes: readonly string[];
	clean: boolean;
}

function sameSchedule(actual: readonly AutoUpdateWindow[], expected: readonly AutoUpdateWindow[]) {
	function encode({ day, startHour, endHour }: AutoUpdateWindow) {
		return `${day}:${startHour}:${endHour}`;
	}
	return actual.map(encode).sort().join(",") === expected.map(encode).sort().join(",");
}

export const checkPostgresSchedules = Effect.fn("Railway.checkPostgresSchedules")(function* (
	target: PostgresScheduleTarget,
	declaration: PostgresScheduleDeclaration,
) {
	const [schedules, autoUpdates] = yield* Effect.all(
		[scheduleRequests.readBackupSchedules(target.volumeInstanceId), scheduleRequests.readAutoUpdates(target.environmentId, target.serviceId)],
		{ concurrency: "unbounded" },
	);
	const actualKinds = new Set(schedules.map(({ kind }) => kind));
	const missing = declaration.backupKinds.filter((kind) => !actualKinds.has(kind));
	let status: PostgresScheduleReport["autoUpdates"]["status"] = "unknown";
	if (autoUpdates !== undefined) {
		status =
			autoUpdates.type === declaration.autoUpdates.type && sameSchedule(autoUpdates.schedule, declaration.autoUpdates.schedule)
				? "match"
				: "mismatch";
	}
	const report: PostgresScheduleReport = {
		autoUpdates: { status, ...(autoUpdates && { actual: autoUpdates }) },
		backupKinds: { missing, schedules },
		changes: [],
		clean: missing.length === 0 && status === "match",
	};
	return report;
});

export const applyPostgresSchedules = Effect.fn("Railway.applyPostgresSchedules")(function* (
	target: PostgresScheduleTarget,
	declaration: PostgresScheduleDeclaration,
) {
	const before = yield* checkPostgresSchedules(target, declaration);
	const changes: string[] = [];
	if (before.backupKinds.missing.length > 0) {
		yield* scheduleRequests.updateBackupKinds(target.volumeInstanceId, declaration.backupKinds);
		changes.push(`set backup kinds to ${declaration.backupKinds.join(", ")}`);
	}
	if (before.autoUpdates.status !== "match") {
		yield* scheduleRequests.updateAutoUpdateSchedule(target.environmentId, target.serviceId, declaration.autoUpdates.schedule);
		changes.push("set auto-update windows");
	}
	const after = yield* checkPostgresSchedules(target, declaration);
	const report: PostgresScheduleReport = { ...after, changes };
	return report;
});
