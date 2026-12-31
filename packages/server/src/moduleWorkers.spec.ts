import { Effect } from "effect";
import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { clubApp, collector, jobsIn, releasedWithoutCommit, replacedPrinter } from "#test/club/story.ts";

const REFUSED = "died with column key error";

clubApp.it(
	"a printer that the app replaces once is the one that its web server and the jobs of two modules use",
	[replacedPrinter],
	function* ({ calls, joins, prints, sends, sendsPoster, works }) {
		const { id } = yield* joins("alice", "1 Elm Street");
		yield* sendsPoster("Summer party");
		yield* sends("a card", id);
		yield* works();

		yield* outcomes([
			["in the web server", () => calls((call) => call("printing.preview", { text: "A draft" })), "Replacement: A draft"],
			["in the worker", () => prints(), ["Replacement: 1 Elm Street", "Replacement: Summer party"]],
		]);
	},
);

clubApp.it(
	"an app that names its own schema has its jobs there and nowhere else",
	[jobsIn("club_jobs")],
	function* ({ jobSchemas, prints, sendsPoster, works }) {
		yield* sendsPoster("Summer party");
		yield* works();

		yield* outcomes([
			["finished jobs", () => prints(), ["Printed: Summer party"]],
			["schemas with jobs", () => jobSchemas(), ["club_jobs"]],
		]);
	},
);

clubApp.it(
	"whoever looks after the app sees which process holds a database connection, where its jobs run, and that a release without a commit cannot hand over",
	[releasedWithoutCommit],
	function* ({ connectedProcesses, logs }) {
		yield* outcomes([
			["processes with a connection", () => connectedProcesses(), ["web", "worker"]],
			["web", () => logs({ message: "The jobs of this app run in its worker, not in this process" }), [{ level: "Info" }]],
			["worker", () => logs({ message: "RAILWAY_GIT_COMMIT_SHA is not set, so the workers of this release do not wait" }), [{ level: "Warn" }]],
		]);
	},
);

clubApp.it(
	"a job's log, span, failure and error report hide the address that the stored member marks sensitive and the reference that the app lists, and its print keeps the address",
	[collector],
	function* ({ joins, leaks, logs, prints, reports, sends, spans, works }) {
		const { id } = yield* joins("alice", "1 Elm Street");
		yield* sends("a card", id);
		yield* sends("an audit", id);
		yield* sends("a charge", id);

		yield* answered(works());

		const member = { address: "<redacted>", id, name: "alice" };
		yield* outcomes([
			["log while starting", () => logs({ message: "mailer connected" }), [{ details: { badge: "<redacted>", password: "<redacted>" } }]],
			["job's log", () => logs({ message: "member card printed" }), [{ details: member }]],
			["job's span", () => spans("members.card"), [{ attributes: { member } }]],
			["defect in the report", () => reports(), expect.arrayContaining([{ member }])],
			["leaks", () => leaks("1 Elm Street", `cus_${id}`), []],
			[
				"failed attempts",
				() => Effect.map(logs({ message: "Job attempt failed" }), (attempts) => attempts.map(({ reason }) => reason).sort()),
				[
					expect.stringContaining('{"_tag":"ChargeDeclined","customerReference":"<redacted>"'),
					expect.stringContaining('{"member":{"address":"<redacted>"'),
				],
			],
			["print", () => prints(), ["Printed: 1 Elm Street"]],
		]);
	},
);

clubApp.it("neither process starts without the key that its members' cards are sealed with", [], function* ({ startsWithoutKey }) {
	yield* outcomes([
		["web server", () => startsWithoutKey("web"), REFUSED],
		["worker", () => startsWithoutKey("worker"), REFUSED],
	]);
});
