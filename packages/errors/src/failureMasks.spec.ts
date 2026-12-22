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
			recipient: { address: "<redacted>" },
			visible: "The card was declined",
		});
	},
);

failureMasks.it(
	"a failure or defect that is sensitive as a whole leaves nothing but the mask, and a stack goes with the sensitive message it repeats",
	[],
	function* ({ dies, fails }) {
		yield* outcomes([
			["a sensitive text", () => fails("whisper"), "<redacted>"],
			["a place with a sensitive street, sent as one line", () => fails("locate"), "<redacted>"],
			["a sensitive message above its stack", () => fails("crash"), { message: "<redacted>", stack: "<redacted>" }],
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
				() => maskedInLogs("order", ["address", "contact", "phrase", "pickup", "visible"]),
				["address", "contact", "phrase", "pickup"],
			],
			["greet's failure", () => fails("greet"), { contact: "the front desk" }],
			["greet's logs", () => maskedInLogs("greet", ["address", "contact"]), []],
		]);
	},
);
