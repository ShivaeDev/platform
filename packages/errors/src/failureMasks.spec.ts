import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { failureMasks } from "#test/failureMasks.ts";

failureMasks.it(
	"a failure masks each field its schema marks, however the schema nests, renames or rebuilds it, and keeps its public fields",
	[],
	function* ({ fails }) {
		expect(yield* fails("order")).toStrictEqual({
			_tag: "Declined",
			amount: 0,
			branch: { office: "North" },
			codes: [],
			contact: "<redacted>",
			customer: { reference: "<redacted>" },
			delivery: { firstLine: "<redacted>", secondLine: "<redacted>" },
			labels: {},
			login: { phrase: "<redacted>" },
			nickname: "<redacted>",
			notes: ["ring twice", { aside: "<redacted>" }],
			phone: "<redacted>",
			pickup: "<redacted>",
			profile: { active: false, closed: null, kind: "person", manager: 0, seat: ["<redacted>"] },
			recipient: { address: "<redacted>" },
			refund: { _tag: "Some", value: { sum: 0, when: "tomorrow" } },
			stop: ["the north gate", { contact: "<redacted>" }],
			token: 0,
			tree: { folders: [{ folders: [], title: "leaf" }], title: "root" },
			visible: "The card was declined",
		});
	},
);

failureMasks.it(
	"a failure or defect that is sensitive as a whole leaves nothing but the mask, a stack goes with the sensitive message it repeats, and a record loses the values under secret names",
	[],
	function* ({ dies, fails }) {
		yield* outcomes([
			["a sensitive text", () => fails("whisper"), "<redacted>"],
			["a place with a sensitive street, sent as one line", () => fails("locate"), "<redacted>"],
			["a list of sensitive texts, whose length tells too", () => fails("guests"), []],
			["a sensitive choice", () => fails("sealed"), "<redacted>"],
			["a public object beside a sensitive text", () => fails("mixed"), { reason: "closed" }],
			["a sensitive message above its stack", () => fails("crash"), { message: "<redacted>", stack: "<redacted>" }],
			["a record with a key that names a secret", () => fails("tally"), { counts: { speed: 3, token: 0 } }],
			["a sensitive defect", () => dies("whisper", "private words"), "<redacted>"],
		]);
	},
);

failureMasks.it(
	"an RPC's marks cover its defects and the names its fields have on the wire, and leave another RPC's contact readable",
	[],
	function* ({ dies, fails, maskedInLogs }) {
		yield* outcomes([
			[
				"order's defect",
				() => dies("order", { address: "private address", contact: "private contact", step: "charge" }),
				{
					address: "<redacted>",
					contact: "<redacted>",
					step: "charge",
				},
			],
			[
				"order's logs",
				() => maskedInLogs("order", ["address", "contact", "customer", "phrase", "pickup", "visible"]),
				["address", "contact", "phrase", "pickup"],
			],
			["greet's failure", () => fails("greet"), { contact: "the front desk" }],
			["greet's logs", () => maskedInLogs("greet", ["address", "contact"]), []],
		]);
	},
);
