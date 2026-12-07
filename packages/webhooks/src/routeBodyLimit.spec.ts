import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { inbox, routeCapsBodies } from "#test/story.ts";

inbox.it(
	"a route capped at 128 bytes answers a 200-byte delivery the host would accept with 413 Payload Too Large naming its own limit, and stores no receipt and queues no job",
	[routeCapsBodies(128)],
	function* ({ answer, deliver, handledJobs, storedReceipts }) {
		yield* deliver("a signed issue 42 delivery of 200 bytes");

		yield* outcomes([
			["answer", () => answer(), "413 Payload Too Large problem: Request bodies are limited to 128 bytes"],
			["handled jobs", () => handledJobs(), []],
			["stored receipts", () => storedReceipts(), []],
		]);
	},
);

inbox.it(
	"a route allowing 512 bytes queues a 400-byte delivery over the host's 256-byte limit",
	[routeCapsBodies(512)],
	function* ({ answer, deliver, handledJobs }) {
		yield* deliver("a signed issue 42 delivery of 400 bytes");

		yield* outcomes([
			["answer", () => answer(), "202 Accepted: queued"],
			["handled jobs", () => handledJobs(), ["webhook-audit for issue 42", "webhook-issue for issue 42"]],
		]);
	},
);

inbox.it("without its own cap, the route answers the same 400-byte delivery with the host's 413", [], function* ({ answer, deliver }) {
	yield* deliver("a signed issue 42 delivery of 400 bytes");

	expect(yield* answer()).toBe("413 Payload Too Large problem: Request bodies are limited to 256 bytes");
});
