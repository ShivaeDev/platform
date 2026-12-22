import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hostInCheckMode, inbox, signingKeyMissing } from "#test/inbox.ts";

inbox.it(
	"a host that only checks its migrations does not start until the receipts of its own schema are migrated, and says what is missing",
	[hostInCheckMode("webhooks")],
	function* ({ anOlderReleaseCreatesReceipts, appliesReceipts, hostStarts }) {
		expect(yield* hostStarts()).toContain("component webhook-receipts: webhooks.webhook_receipts is missing. Run the deployment migration command.");

		yield* anOlderReleaseCreatesReceipts();
		expect(yield* hostStarts()).toContain(
			"component webhook-receipts: pending receipt migrations: create_receipts, receipt_job_ids, receipt_received_at_index. Run the deployment migration command.",
		);

		yield* appliesReceipts();
		yield* outcomes([
			["the second deployment", () => appliesReceipts(), undefined],
			["the host", () => hostStarts(), "started"],
		]);
	},
);

inbox.it("a missing signing key stops the application at startup, and the refusal names the key", [signingKeyMissing], function* ({ hostStarts }) {
	expect(yield* hostStarts()).toBe("refused to start with WrongSetting: WEBHOOK_SECRET is not set");
});
