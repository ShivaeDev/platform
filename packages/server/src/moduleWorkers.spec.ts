import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { moduleWorkers, releasedWithoutCommit, replacedPublisher } from "#test/modules/workerStory.ts";

moduleWorkers.it(
	"a publisher the application replaces once is the one its host and both its workers use",
	[replacedPublisher],
	function* ({ complete, index, preview, publish, published }) {
		expect(yield* preview("A draft")).toBe("Replacement: A draft");

		yield* publish("A note");
		yield* index("A task");
		yield* complete();

		expect(yield* published()).toStrictEqual(["Replacement: A note", "Replacement: A task"]);
	},
);

moduleWorkers.it(
	"whoever looks after the app sees which process holds a database connection, where its jobs run, and that a release without a commit cannot hand over",
	[releasedWithoutCommit],
	function* ({ connectedProcesses, startMessages }) {
		const warning = expect.stringContaining("Warn: RAILWAY_GIT_COMMIT_SHA is not set, so open pages do not learn of this release");

		yield* outcomes([
			["processes with a connection", () => connectedProcesses(), ["web", "worker"]],
			["web", () => startMessages("web"), expect.arrayContaining([warning, "Info: The jobs of this app run in its worker, not in this process"])],
			["worker", () => startMessages("worker"), expect.arrayContaining([warning])],
		]);
	},
);
