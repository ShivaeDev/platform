import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { DELIVERY_ID } from "#test/deliver.ts";
import { firstReceiptUpdateFails, inbox, telemetryCollector } from "#test/inbox.ts";

const JOBS = ["webhook-audit for issue 42", "webhook-issue for issue 42"];
const NOTHING = { jobs: [], receipts: [] };
const RECEIPT = {
	"delivery_id": DELIVERY_ID,
	event: "issues",
	"job_ids": ["webhook-issue for issue 42", "webhook-audit for issue 42"],
	outcome: "queued",
	"received_at": expect.any(Date),
	source: "github",
};
const UNVERIFIED = "401 Unauthorized problem: The delivery signature did not verify";
const UNREADABLE = "400 Bad Request problem: The delivery payload did not decode";

inbox.it(
	"a signed delivery is queued once: the sender's repeat adds nothing, and only what its mapping passed on is stored",
	[telemetryCollector],
	function* ({ deliver, exportedTelemetry, handledJobs, secretsSeenIn, stored }) {
		yield* outcomes([
			["the delivery", () => deliver("the signed issue 42 delivery"), "202 Accepted: queued"],
			["the sender's repeat", () => deliver("the signed issue 42 delivery"), "200 OK: already received"],
			["the workers handled", () => handledJobs(), JOBS],
			["the exported telemetry", () => exportedTelemetry(), expect.stringContaining("Webhooks.receive")],
			["secrets seen in", () => secretsSeenIn(), []],
		]);

		expect(yield* stored()).toStrictEqual({
			jobs: [
				{ data: { delivery: { event: "issues", id: DELIVERY_ID, source: "github" }, number: 42 }, name: "webhook-audit" },
				{ data: { number: 42 }, name: "webhook-issue" },
			],
			receipts: [RECEIPT],
		});
	},
);

inbox.it(
	"a delivery that is unsigned, forged, too old, malformed, too large or for an unknown source is refused and leaves nothing",
	[telemetryCollector],
	function* ({ deliver, secretsSeenIn, stored }) {
		yield* outcomes([
			["no signature", () => deliver("a delivery without a signature"), UNVERIFIED],
			["a wrong signature", () => deliver("a delivery with a wrong signature"), UNVERIFIED],
			["a wrong signature on a body that is not JSON", () => deliver("a non-JSON delivery with a wrong signature"), UNVERIFIED],
			["a stale timestamp", () => deliver("a delivery with a stale timestamp"), UNVERIFIED],
			["no delivery ID", () => deliver("a delivery without a delivery ID"), "400 Bad Request problem: Invalid delivery"],
			["no event header", () => deliver("a delivery without an event header"), "400 Bad Request problem: Invalid delivery"],
			["a body that is not JSON", () => deliver("a signed non-JSON delivery"), UNREADABLE],
			["a field its schema rejects", () => deliver("an issue delivery whose number is a string"), UNREADABLE],
			[
				"a body over the limit",
				() => deliver("a delivery over the host's 256-byte limit"),
				"413 Payload Too Large problem: Request bodies are limited to 256 bytes",
			],
			["an unknown source", () => deliver("a delivery to an unregistered source"), "404 Not Found problem: Unknown webhook source"],
			["a source named constructor", () => deliver("a delivery to a source named constructor"), "404 Not Found problem: Unknown webhook source"],
			["what is stored", () => stored(), NOTHING],
			["the stale delivery with a fresh timestamp", () => deliver("a delivery with a fresh timestamp"), "202 Accepted: queued"],
			["secrets seen in", () => secretsSeenIn(), []],
		]);
	},
);

inbox.it(
	"a delivery the application does not want is answered ignored, with the application's reason, and its repeat adds nothing",
	[telemetryCollector],
	function* ({ deliver, secretsSeenIn, stored }) {
		const ignored = { "job_ids": [], outcome: "ignored", source: "github" };

		yield* outcomes([
			["an event nobody listed", () => deliver("an unlisted event whose private body is not JSON"), "200 OK: ignored"],
			["its repeat", () => deliver("an unlisted event whose private body is not JSON"), "200 OK: already received"],
			["an event that maps to no jobs", () => deliver("a ping"), "200 OK: ignored"],
			[
				"an event the mapping ignores for a reason",
				() => deliver("a delivery for a repository the app is off for"),
				"200 OK: ignored: the app is off for this repository",
			],
			[
				"what is stored",
				() => stored(),
				{
					jobs: [],
					receipts: [
						{ ...ignored, "delivery_id": "paused-1", event: "paused" },
						{ ...ignored, "delivery_id": "ping-1", event: "ping" },
						{ ...ignored, "delivery_id": "unlisted-1", event: "unlisted" },
					],
				},
			],
			["secrets seen in", () => secretsSeenIn(), []],
		]);
	},
);

inbox.it(
	"of two copies sent at once, one is queued and the other, which waited for its receipt, is told so",
	[],
	function* ({ answers, deliverTwoCopiesTogether, handledJobs, stored }) {
		yield* deliverTwoCopiesTogether();

		yield* outcomes([
			["answers", () => answers(), ["200 OK: already received", "202 Accepted: queued"]],
			["the workers handled", () => handledJobs(), JOBS],
			["what is stored", () => stored(), { receipts: [RECEIPT] }],
		]);
	},
);

inbox.it(
	"when the first of two copies sent at once fails, the second, which waited for its receipt, does the work",
	[firstReceiptUpdateFails],
	function* ({ answers, deliverTwoCopiesTogether, handledJobs, stored }) {
		yield* deliverTwoCopiesTogether();

		yield* outcomes([
			["answers", () => answers(), ["202 Accepted: queued", "503 Service Unavailable problem"]],
			["the workers handled", () => handledJobs(), JOBS],
			["what is stored", () => stored(), { receipts: [RECEIPT] }],
		]);
	},
);
