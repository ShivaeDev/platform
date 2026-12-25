import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hasAccount, jobsStory, sessionEnded } from "#test/jobsStory.ts";

jobsStory.it(
	"an owner whose session ended opens the bookmark of the jobs page, signs in and is there; a member sees that no such page exists, and the server refuses the member's own request",
	[sessionEnded("Olivia", "owner"), hasAccount("Milo", "user")],
	function* ({ opensAddress, page, queues, readsQueuesDirectly, signsIn }) {
		yield* opensAddress("Olivia", "/admin/jobs");
		expect(yield* page()).toBe("Sign in at /sign-in?returnTo=%2Fadmin%2Fjobs");
		yield* signsIn("Olivia");
		yield* outcomes([
			["her page", () => page(), "Jobs at /admin/jobs"],
			["the queues on it", () => queues(), ["Mail", "Sync", "Scheduled", "Mail new errors", "Erase deleted rows", "Sweep expired auth sessions"]],
		]);

		yield* opensAddress("Milo", "/admin/jobs");
		yield* outcomes([
			["his page", () => page(), "Page not found at /admin/jobs"],
			["his own request", () => readsQueuesDirectly("Milo"), "forbidden"],
		]);
	},
);
