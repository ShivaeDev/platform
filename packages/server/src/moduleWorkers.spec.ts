import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector, moduleWorkers, releasedWithoutCommit, replacedPublisher, sensitiveKeys } from "#test/modules/workerStory.ts";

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

moduleWorkers.it(
	"a worker masks a password it logs while it starts, the address its stored member marks sensitive and the customerReference the app lists in every log, error report and exported span of its jobs, while the printed card keeps the address",
	[collector, sensitiveKeys("customerReference")],
	function* ({
		auditMember,
		chargeMember,
		complete,
		exportedCardSpan,
		joinMember,
		printCard,
		printedAddresses,
		recordedWorkerDefect,
		recordedWorkerFailures,
		recordedWorkerLog,
		reportedWorkerDefect,
	}) {
		const id = yield* joinMember("alice", "1 Elm Street");
		yield* printCard(id);
		yield* auditMember(id);
		yield* chargeMember(id);

		yield* answered(complete());

		const member = { address: "<redacted>", id, name: "alice" };
		yield* outcomes([
			["log while starting", () => recordedWorkerLog("member mailer connected"), { host: "smtp.example.test", password: "<redacted>" }],
			["job's log", () => recordedWorkerLog("member card printed"), member],
			["job's span", () => exportedCardSpan(), member],
			["logged defect", () => recordedWorkerDefect("member audit failed"), { member }],
			["reported defect", () => reportedWorkerDefect(), { member }],
			[
				"failed attempts",
				() => recordedWorkerFailures("Job attempt failed"),
				expect.arrayContaining([{ member }, { _tag: "ChargeDeclined", customerReference: "<redacted>", id }]),
			],
			["printed card", () => printedAddresses(), ["1 Elm Street"]],
		]);
	},
);
