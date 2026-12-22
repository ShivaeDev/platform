import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { badgeListed, collector, loggingWebEffect } from "#test/defined-modules/hostTraits.ts";
import { definedModulesHost } from "#test/defined-modules/story.ts";

definedModulesHost.it(
	"a module operation's row reaches alice whole and its defect reaches her as an internal server error, while the row in its log, its exported span and its logged defect masks the fields the stored model marks sensitive or server-only",
	[collector],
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
	"a password, a model-marked address and a badge the app lists are masked in a log the web Effect writes, in a log from a fiber it forked and in a log through a context it captured, as in a served operation's log",
	[loggingWebEffect, badgeListed],
	function* ({ capturedContextLog, constructionLog, forkedFiberLog, joinMember, loggedMember, showMember }) {
		yield* joinMember("alice", "1 Elm Street");
		yield* showMember(1);

		yield* outcomes([
			["web Effect's log", () => constructionLog(), { address: "<redacted>", badge: "<redacted>", password: "<redacted>" }],
			["forked fiber's log", () => forkedFiberLog(), { address: "<redacted>", badge: "<redacted>", password: "<redacted>" }],
			["captured context's log", () => capturedContextLog(), { address: "<redacted>", badge: "<redacted>", password: "<redacted>" }],
			["served operation's log", () => loggedMember(), { address: "<redacted>", id: 1, name: "alice", passcode: "<redacted>" }],
		]);
	},
);
