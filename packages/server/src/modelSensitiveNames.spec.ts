import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { badgeListedInConfig, builtInApplicationEffect, collector, loggingApplicationEffect } from "#test/defined-modules/applicationForm.ts";
import { definedModulesHost } from "#test/defined-modules/story.ts";

definedModulesHost.it(
	"a module operation's row reaches alice whole and its defect reaches her as an internal server error, while the row in its log and in its logged defect masks the fields the stored model marks sensitive or server-only",
	[],
	function* ({ auditMember, joinMember, loggedDefect, loggedMember, showMember }) {
		yield* joinMember("alice", "1 Elm Street");

		yield* outcomes([
			["shown member", () => showMember(1), { address: "1 Elm Street", id: 1, name: "alice" }],
			["logged member", () => loggedMember(), { address: "<redacted>", id: 1, name: "alice", passcode: "<redacted>" }],
			["audit answer", () => auditMember(1), "failed with internal server error"],
			["logged audit defect", () => loggedDefect(), { member: { address: "<redacted>", id: 1, name: "alice" } }],
		]);
	},
);

definedModulesHost.it(
	"an operation served by a host whose application Effect builds the repositories reads their owned models, with their tables and owner columns, and not the unowned one",
	[builtInApplicationEffect],
	function* ({ ownedModels }) {
		expect(yield* ownedModels()).toStrictEqual([
			{ column: "ownerId", table: "notebooks" },
			{ column: "userId", table: "reminders" },
		]);
	},
);

definedModulesHost.it(
	"a host whose application Effect builds the repositories masks the fields their model marks sensitive or server-only in an operation's log, its logged defect and its exported span",
	[builtInApplicationEffect, collector],
	function* ({ auditMember, exportedMemberSpan, joinMember, loggedDefect, loggedMember, showMember }) {
		yield* joinMember("alice", "1 Elm Street");

		yield* outcomes([
			["shown member", () => showMember(1), { address: "1 Elm Street", id: 1, name: "alice" }],
			["logged member", () => loggedMember(), { address: "<redacted>", id: 1, name: "alice", passcode: "<redacted>" }],
			["exported span", () => exportedMemberSpan(), { address: "<redacted>", id: 1, name: "alice" }],
			["audit answer", () => auditMember(1), "failed with internal server error"],
			["logged audit defect", () => loggedDefect(), { member: { address: "<redacted>", id: 1, name: "alice" } }],
		]);
	},
);

definedModulesHost.it(
	"readings read with raw SQL and decoded with a Schema class that marks pulse sensitive reach alice whole, while readings.latest's log and exported span and readings.record's logged defect mask pulse",
	[collector],
	function* ({ exportedReadingsSpan, loggedDefect, loggedReadings, readLatest, recordReading }) {
		yield* recordReading("Monday", 72);

		yield* outcomes([
			["latest readings", () => readLatest(), [{ day: "Monday", pulse: 72 }]],
			["logged readings", () => loggedReadings(), { readings: [{ day: "Monday", pulse: "<redacted>" }] }],
			["exported span", () => exportedReadingsSpan(), [{ day: "Monday", pulse: "<redacted>" }]],
			["Monday recorded again", () => recordReading("Monday", 80), "failed with internal server error"],
			["logged record defect", () => loggedDefect(), { reading: { day: "Monday", pulse: "<redacted>" } }],
		]);
	},
);

definedModulesHost.it(
	"the first update readings.$changes delivers carries alice's pulse, while the log of the readings.latest run behind it masks pulse",
	[],
	function* ({ loggedReadings, recordReading, subscribeToLatest }) {
		yield* recordReading("Monday", 72);

		yield* outcomes([
			["first update", () => subscribeToLatest(), [{ day: "Monday", pulse: 72 }]],
			["logged readings", () => loggedReadings(), { readings: [{ day: "Monday", pulse: "<redacted>" }] }],
		]);
	},
);

definedModulesHost.it(
	"a password, a model-marked address and a config-listed badge are masked in a log the application Effect writes, in a log from a fiber it forked and in a log through a context it captured, as in a served operation's log",
	[builtInApplicationEffect, loggingApplicationEffect, badgeListedInConfig],
	function* ({ capturedContextLog, constructionLog, forkedFiberLog, joinMember, loggedMember, showMember }) {
		yield* joinMember("alice", "1 Elm Street");
		yield* showMember(1);

		yield* outcomes([
			["application Effect's log", () => constructionLog(), { address: "<redacted>", badge: "<redacted>", password: "<redacted>" }],
			["forked fiber's log", () => forkedFiberLog(), { address: "<redacted>", badge: "<redacted>", password: "<redacted>" }],
			["captured context's log", () => capturedContextLog(), { address: "<redacted>", badge: "<redacted>", password: "<redacted>" }],
			["served operation's log", () => loggedMember(), { address: "<redacted>", id: 1, name: "alice", passcode: "<redacted>" }],
		]);
	},
);
