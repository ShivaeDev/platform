import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { appInstance as app } from "#test/appInstance.ts";

app.it(
	"an app's own database is private to it, is backed up before each migration, keeps the newest dumps and has its data again after a restart",
	[],
	function* ({ aSecondPasses, backupContents, clusterRunning, migrate, socketPermissions, start, startFromPath, stop, storedValue, tcpPortOpen }) {
		yield* startFromPath();
		yield* migrate("first");
		yield* aSecondPasses();
		yield* migrate("second");
		yield* aSecondPasses();
		yield* migrate("third");

		yield* outcomes([
			["dumps", () => backupContents(), [expect.stringContaining("\nfirst\n"), expect.stringContaining("\nsecond\n")]],
			["socket directory permissions", () => socketPermissions(), "700"],
			["TCP listener", () => tcpPortOpen(), false],
			["stored value", () => storedValue(), "third"],
		]);

		yield* stop();
		expect(yield* clusterRunning()).toBe(false);

		yield* start();

		expect(yield* storedValue()).toBe("third");
	},
	60_000,
);

app.it(
	"an app refuses to start on data that another major version of PostgreSQL wrote",
	[],
	function* ({ start, stop, markDifferentMajor, tryStart, outcome }) {
		yield* start();
		yield* stop();
		yield* markDifferentMajor();

		yield* tryStart();

		expect(yield* outcome()).toBe("data belongs to PostgreSQL 99");
	},
	60_000,
);

app.it(
	"a migration whose backup fails does not run and leaves the stored data as it was",
	[],
	function* ({ start, migrate, denyBackupWrites, tryMigrate, outcome, storedValue }) {
		yield* start();
		yield* migrate("before");
		yield* denyBackupWrites();

		yield* tryMigrate("after");

		yield* outcomes([
			["migration refusal", () => outcome(), "backup permission denied"],
			["stored value", () => storedValue(), "before"],
		]);
	},
	60_000,
);
