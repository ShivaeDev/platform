import { volume } from "railway/iac";
import type { DatabaseServiceConfig } from "#railway/databaseService.ts";

const disk = volume("postgres-data");

// @ts-expect-error Each app must choose its database limits.
const missingLimits: DatabaseServiceConfig = { volume: disk };

const missingCpu: DatabaseServiceConfig = {
	// @ts-expect-error Each app must choose its CPU limit.
	limits: { memoryBytes: 536_870_912 },
	volume: disk,
};

const missingMemory: DatabaseServiceConfig = {
	// @ts-expect-error Each app must choose its memory limit.
	limits: { cpu: 1 },
	volume: disk,
};

const diskLimit: DatabaseServiceConfig = {
	// @ts-expect-error The volume owns the disk size, not the container limits.
	limits: { cpu: 1, diskBytes: 1_073_741_824, memoryBytes: 536_870_912 },
	volume: disk,
};

const trimOptions: DatabaseServiceConfig = {
	limits: { cpu: 1, memoryBytes: 536_870_912 },
	// @ts-expect-error The page-cache trim runs with one fixed threshold and interval.
	pageCacheTrim: { thresholdBytes: 100 },
	volume: disk,
};

void [missingLimits, missingCpu, missingMemory, diskLimit, trimOptions];
