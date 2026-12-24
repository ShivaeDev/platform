import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { DELIVERY_ID } from "#test/deliver.ts";
import { inbox, ledgerKept, telemetryCollector } from "#test/inbox.ts";

const NOTHING = { jobs: [], receipts: [] };
const UNAVAILABLE = "503 Service Unavailable problem";

inbox.it(
	"whatever fails while a delivery is received is answered 503, or 500 for a defect, is logged by its tag and the delivery alone and leaves nothing",
	[telemetryCollector],
	function* ({ exportedTelemetry, failedRequests, failureOf, losesTheReceiptsTable, secretsSeenIn, stored }) {
		yield* outcomes([
			["a schema error", () => failureOf("a delivery whose mapping fails with a schema error"), { answer: UNAVAILABLE, logged: ["SchemaError"] }],
			[
				"a frozen error",
				() => failureOf("a delivery whose mapping fails with a frozen error"),
				{ answer: UNAVAILABLE, logged: ["MappingUnavailable"] },
			],
			[
				"a body limit error",
				() => failureOf("a delivery whose mapping fails with a body limit error"),
				{ answer: UNAVAILABLE, logged: ["RequestBodyTooLarge"] },
			],
			[
				"an unauthorized error",
				() => failureOf("a delivery whose mapping fails with an unauthorized error"),
				{ answer: UNAVAILABLE, logged: ["WebhookUnauthorized"] },
			],
			[
				"an error that quotes the payload",
				() => failureOf("a delivery whose mapping copies its title into an error"),
				{ answer: UNAVAILABLE, logged: ["PayloadRejected"] },
			],
			[
				"a failure that is the payload's text",
				() => failureOf("a delivery whose mapping fails with its title"),
				{ answer: UNAVAILABLE, logged: ["Unknown"] },
			],
			["a defect that quotes the payload", () => failureOf("a delivery whose mapping dies with its title"), { answer: "500 Internal Server Error" }],
			["what is stored", () => stored(), NOTHING],
		]);

		yield* losesTheReceiptsTable();
		yield* outcomes([
			[
				"a lost receipts table",
				() => failureOf("the signed issue 42 delivery"),
				{ answer: UNAVAILABLE, logged: ["SqlError"], named: [`github ${DELIVERY_ID}`] },
			],
			["the exported telemetry", () => exportedTelemetry(), expect.stringContaining("PayloadRejected")],
			["secrets seen in", () => secretsSeenIn(), []],
			[
				"the failures on the request spans",
				() => failedRequests(),
				[
					expect.stringContaining("SchemaError"),
					expect.stringContaining("MappingUnavailable"),
					expect.stringContaining("RequestBodyTooLarge"),
					expect.stringContaining("WebhookUnauthorized"),
					expect.stringContaining("PayloadRejected"),
					expect.stringContaining("Unknown"),
					expect.stringContaining("Unknown"),
					expect.stringContaining("SqlError"),
				],
			],
		]);
	},
);

inbox.it(
	"when a delivery's second job cannot be enqueued nothing of it stays, and the sender's retry is queued",
	[],
	function* ({ deliver, failureOf, handledJobs, nextAuditEnqueueFails, stored }) {
		yield* nextAuditEnqueueFails();

		yield* outcomes([
			["the delivery", () => failureOf("the signed issue 42 delivery"), { answer: UNAVAILABLE, logged: ["PgBossError"] }],
			["what is stored", () => stored(), NOTHING],
			["the sender's retry", () => deliver("the signed issue 42 delivery"), "202 Accepted: queued"],
			["the workers handled", () => handledJobs(), ["webhook-audit for issue 42", "webhook-issue for issue 42"]],
		]);
	},
);

inbox.it(
	"a resource that a mapping opens is closed before the receipt commits and before the sender hears back, accepted or refused",
	[],
	function* ({ deliver, resourceLifecycle }) {
		const lifecycle = ["opened", "closed before the receipt committed"];

		yield* outcomes([
			["an accepted delivery", () => deliver("a delivery using a resource"), "202 Accepted: queued"],
			["its resource, once it is answered", () => resourceLifecycle(), lifecycle],
			["a refused delivery", () => deliver("a delivery using a resource that is then refused"), UNAVAILABLE],
			["its resource, once it is answered", () => resourceLifecycle(), lifecycle],
		]);
	},
);

inbox.it(
	"what a mapping writes commits with the receipt and is announced, a repeat does not run the mapping, and a refused delivery takes its write back",
	[ledgerKept],
	function* ({ announcedLedgerChanges, deliver, failureOf, storedLedgerEntries }) {
		yield* outcomes([
			["the delivery", () => deliver("a delivery whose mapping enters issue 42 in the ledger"), "202 Accepted: queued"],
			["the announced changes", () => announcedLedgerChanges(), ["issue-ledger"]],
			["the ledger", () => storedLedgerEntries(), [42]],
			[
				"the sender's repeat",
				() => failureOf("a delivery whose mapping enters issue 42 in the ledger"),
				{ answer: "200 OK: already received", logged: [] },
			],
			[
				"a delivery the mapping refuses after its write",
				() => failureOf("a delivery whose mapping enters issue 43 in the ledger and then refuses it"),
				{ answer: UNAVAILABLE, logged: ["LedgerEntryRefused"] },
			],
			["the ledger", () => storedLedgerEntries(), [42]],
			["the announced changes", () => announcedLedgerChanges(), ["issue-ledger"]],
		]);
	},
);
