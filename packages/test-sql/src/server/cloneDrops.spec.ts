import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { worker } from "#test/worker.ts";
import { cloneClosed, cloneOpen, dropBlocked, dropRefused, roleOfItsOwn, workerStarted } from "#test/workerTraits.ts";

worker.it(
	"a drop that PostgreSQL refuses for lack of connections is tried again until it succeeds",
	[roleOfItsOwn, workerStarted, cloneOpen, dropRefused],
	function* ({ cloneDatabase, connectionsReturn, retryIntervalPasses }) {
		expect(yield* cloneDatabase()).toBe("exists");

		yield* connectionsReturn();
		yield* retryIntervalPasses();

		expect(yield* cloneDatabase()).toBe("dropped");
	},
);

worker.it(
	"a worker that closes has dropped every copy, also the clone that was still waiting for its drop, and keeps the template for its next spec file",
	[workerStarted, cloneOpen, cloneClosed],
	function* ({ closeWorker, databases }) {
		yield* closeWorker();

		expect(yield* databases()).toBe("one database");
	},
);

worker.it(
	"closing a clone ends its sessions and does not wait for its drop",
	[workerStarted, cloneOpen, dropBlocked],
	function* ({ cloneDatabase, cloneSessions, cloneSessionsOnceEnded, closeClone }) {
		yield* outcomes([
			["the clone's sessions while it is open", () => cloneSessions(), "one session"],
			["closing the clone", () => closeClone(), "closed"],
			["the clone's sessions afterwards", () => cloneSessionsOnceEnded(), "no sessions"],
			["the clone's database", () => cloneDatabase(), "exists"],
		]);
	},
);
