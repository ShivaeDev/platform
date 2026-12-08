import { expect } from "vitest";
import { delivered, inbox, manyReceiptsReceived, receiptsAged, receiptsInSchema, receiptsReceived } from "#test/story.ts";

const ping = { event: "ping", jobs: [], outcome: "ignored", source: "github" } as const;
const BACKLOG = 2500;
const agedReceipts = receiptsReceived([
	["old-1", 45],
	["old-2", 40],
	["old-3", 31],
	["recent-1", 29],
]);

inbox.it(
	"the retention schedule deletes every receipt older than 30 days and keeps the younger one",
	[agedReceipts],
	function* ({ retentionRuns, storedReceipts }) {
		expect(yield* storedReceipts()).toStrictEqual(["old-1", "old-2", "old-3", "recent-1"].map((delivery) => ({ ...ping, delivery })));

		yield* retentionRuns();

		expect(yield* storedReceipts()).toStrictEqual([{ ...ping, delivery: "recent-1" }]);
	},
);

inbox.it(
	"the retention schedule keeps deleting past one batch until all 2,500 receipts older than 30 days are gone, and keeps the younger one",
	[manyReceiptsReceived(BACKLOG, 31), receiptsReceived([["recent-1", 29]])],
	function* ({ retentionRuns, storedReceiptCount, storedReceipts }) {
		expect(yield* storedReceiptCount()).toBe(BACKLOG + 1);

		yield* retentionRuns();

		expect(yield* storedReceipts()).toStrictEqual([{ ...ping, delivery: "recent-1" }]);
	},
);

inbox.it(
	"with receipts in schema webhooks, the retention schedule deletes the old receipt there and keeps the younger one",
	[
		receiptsInSchema("webhooks"),
		receiptsReceived([
			["old-1", 31],
			["recent-1", 29],
		]),
	],
	function* ({ retentionRuns, storedReceipts }) {
		yield* retentionRuns();

		expect(yield* storedReceipts()).toStrictEqual([{ ...ping, delivery: "recent-1" }]);
	},
);

inbox.it(
	"once retention deletes the receipt of issue 42, the sender's redelivery is no longer a duplicate and is answered queued",
	[delivered("the signed issue 42 delivery"), receiptsAged(31)],
	function* ({ answer, deliver, retentionRuns }) {
		yield* retentionRuns();

		yield* deliver("the signed issue 42 delivery");

		expect(yield* answer()).toBe("202 Accepted: queued");
	},
);

inbox.it("the retention schedule is registered as webhook-receipts-retention, daily at 04:23 UTC", [], function* ({ registeredSchedules }) {
	expect(yield* registeredSchedules()).toStrictEqual([{ cron: "23 4 * * *", name: "webhook-receipts-retention", timezone: "UTC" }]);
});
