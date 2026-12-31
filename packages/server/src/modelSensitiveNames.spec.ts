import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { clubApp, collector } from "#test/club/story.ts";

const HIDDEN = "<redacted>";

clubApp.it(
	"a member reaches alice whole and a defect that holds one as an internal server error, while a refusal, log, span and defect hide what the stored model marks sensitive, server-only or sealed",
	[collector],
	function* ({ calls, joins, leaks, logs, spans }) {
		const { id } = yield* joins("alice", "1 Elm Street");

		yield* outcomes([
			["her entry", () => calls((call) => call("members.show", { id })), { address: "1 Elm Street", id, name: "alice" }],
			["her card, opened again", () => calls((call) => call("members.card", { id })), "alice's card"],
			["an audit", () => calls((call) => call("members.audit", { id })), "failed with internal server error"],
			["a refusal that repeats it", () => calls((call) => Effect.flip(call("members.leave", { id }))), { address: HIDDEN, name: "alice" }],
			["log", () => logs({ message: "member shown" }), [{ details: { address: HIDDEN, id, name: "alice", passcode: HIDDEN } }]],
			["span", () => spans("Members.show"), [{ attributes: { member: { address: HIDDEN, id, name: "alice" } } }]],
			["leaks", () => leaks("1 Elm Street", "alice-passcode", "alice's card"), []],
		]);
	},
);

clubApp.it(
	"readings read with raw SQL reach alice whole, in a call and on an open page, while log, span and defect hide the pulse that only their Schema class marks",
	[collector],
	function* ({ calls, liveReadings, logs, spans }) {
		const readings = [{ day: "Monday", pulse: 72 }];
		const hidden = { readings: [{ day: "Monday", pulse: HIDDEN }] };
		yield* calls((call) => call("readings.record", { day: "Monday", pulse: 72 }));

		yield* outcomes([
			["a call", () => calls((call) => call("readings.latest", {})), readings],
			["an open page", () => liveReadings(), { value: readings }],
			["Monday again", () => calls((call) => call("readings.record", { day: "Monday", pulse: 80 })), "failed with internal server error"],
			["log", () => logs({ message: "readings read" }), [{ details: hidden }, { details: hidden }]],
			["span", () => spans("Readings.latest"), [{ attributes: hidden }, { attributes: hidden }]],
			["defect", () => logs({ message: "RPC defect" }), [{ reason: expect.stringContaining('{"reading":{"day":"Monday","pulse":"<redacted>"}}') }]],
		]);
	},
);

clubApp.it(
	"what the app logs while it makes its web options, from a fiber it leaves running and from a callback, hides the same names as a served call",
	[],
	function* ({ logs, logsLater }) {
		yield* logsLater();

		const hidden = [{ details: { address: HIDDEN, badge: HIDDEN, password: HIDDEN } }];
		yield* outcomes([
			["while it makes them", () => logs({ message: "web options made" }), hidden],
			["the fiber", () => logs({ message: "a fiber went on" }), hidden],
			["the callback", () => logs({ message: "a callback was called" }), hidden],
		]);
	},
);
