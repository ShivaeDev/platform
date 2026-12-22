import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { inbox, monthsOfReceipts, receiptsInSchema } from "#test/inbox.ts";

inbox.it(
	"retention clears a backlog of receipts older than 30 days in the application's own schema and keeps the younger one, and an old delivery then counts as new",
	[receiptsInSchema("webhooks"), monthsOfReceipts(1000)],
	function* ({ deliver, handledJobs, retentionRuns, stored, storedReceiptTables }) {
		yield* outcomes([
			["the receipt tables", () => storedReceiptTables(), ["webhooks.webhook_receipts", "webhooks.webhook_receipts_migrations"]],
			["the old delivery, sent again", () => deliver("the signed issue 42 delivery"), "200 OK: already received"],
		]);

		yield* retentionRuns();
		yield* outcomes([
			["the receipts", () => stored(), { receipts: [{ "delivery_id": "recent-1" }] }],
			["the old delivery, sent again", () => deliver("the signed issue 42 delivery"), "202 Accepted: queued"],
			["the workers handled", () => handledJobs(), ["webhook-audit for issue 42", "webhook-issue for issue 42", "webhook-issue for issue 42"]],
		]);
	},
);
