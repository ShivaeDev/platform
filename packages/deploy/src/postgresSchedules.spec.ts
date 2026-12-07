import { expect } from "vitest";
import {
	differentAutoUpdateWindow,
	differentRetention,
	graphqlErrors,
	graphqlErrorsWithStatus,
	missingAutoUpdateReadBack,
	missingWeekly,
	postgresSchedules,
	railwayUnavailable,
} from "#test-support/postgresSchedulesStory.ts";

postgresSchedules.it("a check reports matching backup kinds and auto-update windows without writing", [], function* ({ check, changes }) {
	const report = yield* check();

	expect(report.clean).toBe(true);
	expect(yield* changes()).toStrictEqual([]);
});

postgresSchedules.it("an apply leaves matching Railway schedules untouched", [], function* ({ apply, changes }) {
	const report = yield* apply();

	expect(report.clean).toBe(true);
	expect(yield* changes()).toStrictEqual([]);
});

postgresSchedules.it(
	"an apply creates a missing weekly backup and preserves existing retention",
	[missingWeekly, differentRetention],
	function* ({ apply, changes }) {
		const report = yield* apply();

		expect(report.backupKinds.missing).toStrictEqual([]);
		expect(report.backupKinds.schedules).toContainEqual(expect.objectContaining({ kind: "DAILY", retentionSeconds: 86_400 }));
		expect(yield* changes()).toStrictEqual(["backup kinds: DAILY,WEEKLY,MONTHLY"]);
	},
);

postgresSchedules.it(
	"an apply replaces a different auto-update window with the declared windows",
	[differentAutoUpdateWindow],
	function* ({ apply, changes }) {
		const report = yield* apply();

		expect(report.autoUpdates.status).toBe("match");
		expect(yield* changes()).toStrictEqual(["auto-update windows"]);
	},
);

postgresSchedules.it(
	"a backup retention difference is reported as Railway information without an apply",
	[differentRetention],
	function* ({ check, changes }) {
		const report = yield* check();

		expect(report.clean).toBe(true);
		expect(report.backupKinds.schedules[0]).toMatchObject({ kind: "DAILY", retentionSeconds: 86_400 });
		expect(yield* changes()).toStrictEqual([]);
	},
);

postgresSchedules.it(
	"a check reports auto-updates unknown when environment config has no read-back",
	[missingAutoUpdateReadBack],
	function* ({ check, changes }) {
		const report = yield* check();

		expect(report.autoUpdates.status).toBe("unknown");
		expect(yield* changes()).toStrictEqual([]);
	},
);

postgresSchedules.it(
	"an apply writes declared windows when environment config has no auto-update read-back",
	[missingAutoUpdateReadBack],
	function* ({ apply, changes }) {
		const report = yield* apply();

		expect(report.autoUpdates.status).toBe("match");
		expect(yield* changes()).toStrictEqual(["auto-update windows"]);
	},
);

postgresSchedules.it("Railway's GraphQL errors fail a check with their messages", [graphqlErrors], function* ({ checkRefused }) {
	expect(yield* checkRefused()).toBe("Volume instance not found");
});

postgresSchedules.it(
	"Railway's GraphQL errors on an HTTP failure fail a check with the status and their messages",
	[graphqlErrorsWithStatus],
	function* ({ checkRefused }) {
		expect(yield* checkRefused()).toBe("Railway GraphQL failed: HTTP 400: Volume instance not found");
	},
);

postgresSchedules.it("an HTTP failure from Railway fails a check with its status", [railwayUnavailable], function* ({ checkRefused }) {
	expect(yield* checkRefused()).toBe("Railway GraphQL failed: HTTP 503");
});

postgresSchedules.it(
	"a check Railway never answers fails after thirty seconds",
	[],
	function* ({ railwayGoesSilent, requestTimeoutPasses, startCheck }) {
		yield* railwayGoesSilent();
		yield* startCheck();

		expect(yield* requestTimeoutPasses()).toBe("RailwayGraphqlError: Railway GraphQL failed: timeout");
	},
);
