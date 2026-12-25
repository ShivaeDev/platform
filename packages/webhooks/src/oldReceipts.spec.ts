import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { inbox, monthsOfReceipts, receiptsInSchema } from "#test/inbox.ts";

inbox.it(
	"the next delivery clears the receipts older than 30 days in the application's own schema and keeps the younger one, so an old delivery counts as new",
	[receiptsInSchema("webhooks"), monthsOfReceipts(10)],
	function* ({ deliver, handledJobs, stored, storedReceiptTables }) {
		yield* outcomes([
			["the receipt tables", () => storedReceiptTables(), ["webhooks.webhook_receipts", "webhooks.webhook_receipts_migrations"]],
			["the old delivery, sent again", () => deliver("the signed issue 42 delivery"), "202 Accepted: queued"],
			["the receipts", () => stored(), { receipts: [{ outcome: "queued" }, { "delivery_id": "recent-1" }] }],
			["the workers handled", () => handledJobs(), ["webhook-audit for issue 42", "webhook-issue for issue 42", "webhook-issue for issue 42"]],
		]);
	},
);
