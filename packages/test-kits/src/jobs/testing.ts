import type { TestClock } from "effect/testing";
import { testingController } from "#jobs/adapters/testingController.ts";

export function makePgBossTesting(options: PgBossTestingOptions = {}) {
	return testingController(options);
}

export const testRetryPolicy = Object.freeze({ retryBackoff: false, retryDelay: 0 });

export interface PgBossTestingOptions {
	readonly clock?: TestClock.TestClock;
	readonly retryPolicy?: typeof testRetryPolicy;
}

export type PgBossTesting = ReturnType<typeof makePgBossTesting>;
