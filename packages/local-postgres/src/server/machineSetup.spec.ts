import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { dockerNotInstalled, dockerNotRunning, machine, nativeServer, selectedDockerContext, stoppedContainer } from "#test/machine.ts";

const LOCAL = "postgresql://postgres:postgres@127.0.0.1:55432/example_dev";
const REMOTE = "postgresql://postgres:postgres@example.com:55432/example_test";

machine.it(
	"setup accepts a native PostgreSQL 18.6 on a machine without Docker and leaves its connection limit alone",
	[nativeServer("18.6 (Debian 18.6-1.pgdg13+2)"), dockerNotInstalled],
	function* ({ connectionLimit, outcome, start }) {
		yield* start();

		yield* outcomes([
			["setup", () => outcome(), "started"],
			["connection limit", () => connectionLimit(), 100],
		]);
	},
);

machine.it(
	"setup refuses a running PostgreSQL 17, names both versions and changes no container",
	[nativeServer("17.12 (Debian 17.12-1.pgdg13+1)")],
	function* ({ dockerChanges, outcome, start }) {
		yield* start();

		yield* outcomes([
			["setup", () => outcome(), "refused PostgreSQL 17.12 (Debian 17.12-1.pgdg13+1), expected 18.6"],
			["Docker changes", () => dockerChanges(), []],
		]);
	},
);

machine.it(
	"setup starts the stopped shared container and waits until PostgreSQL answers",
	[stoppedContainer({ refusals: 2 })],
	function* ({ dockerChanges, outcome, start }) {
		yield* start();

		yield* outcomes([
			["Docker changes", () => dockerChanges(), ["docker start development-postgres"]],
			["setup", () => outcome(), "started"],
		]);
	},
);

machine.it(
	"setup gives up within half a minute when PostgreSQL never answers, and passes on the last refusal",
	[stoppedContainer({ refusals: Number.POSITIVE_INFINITY })],
	function* ({ outcome, start }) {
		yield* start();

		expect(yield* outcome()).toBe('failed: psql: error: connection to server at "127.0.0.1", port 5432 failed: Connection refused');
	},
);

machine.it(
	"setup asks for an explicit upgrade of a container with an older image and leaves the container and its volume untouched",
	[stoppedContainer({ image: "postgres:17-alpine", refusals: 0 })],
	function* ({ dockerChanges, outcome, start }) {
		yield* start();

		yield* outcomes([
			["Docker changes", () => dockerChanges(), []],
			["setup", () => outcome(), "failed: The shared PostgreSQL container uses a different image. Preserve its volume and upgrade it explicitly."],
		]);
	},
);

machine.it("setup passes on Docker's own message when its daemon is not running", [dockerNotRunning], function* ({ outcome, start }) {
	yield* start();

	expect(yield* outcome()).toBe("failed: Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?");
});

machine.it("a query without psql and without the shared container says what to install or start", [], function* ({ outcome, query }) {
	yield* query(LOCAL);

	expect(yield* outcome()).toBe("failed: Install psql or start the shared PostgreSQL service with Docker.");
});

machine.it(
	"preparing, starting and querying a remote database are each refused before any command runs",
	[],
	function* ({ commands, outcome, prepare, query, start }) {
		yield* prepare([LOCAL, REMOTE]);
		expect(yield* outcome()).toBe("failed: Use a local database on 127.0.0.1:55432 named example_test.");

		yield* start(REMOTE);
		expect(yield* outcome()).toBe("failed: Use a local database on 127.0.0.1:55432 named postgres.");

		yield* query(REMOTE);
		yield* outcomes([
			["querying", () => outcome(), "failed: Use a local database on 127.0.0.1:55432 named example_test."],
			["commands", () => commands(), []],
		]);
	},
);

machine.it(
	"setup refuses a remote Docker context before it runs anything there",
	[selectedDockerContext("staging", "ssh://staging.example.com")],
	function* ({ dockerCommands, outcome, start }) {
		yield* start();

		yield* outcomes([
			["Docker commands", () => dockerCommands(), []],
			["setup", () => outcome(), "failed: Local database setup requires a local Docker endpoint; remote contexts are refused."],
		]);
	},
);
