import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ALICE_PASSWORD, accountDeletion } from "#test-support/accountDeletion.ts";

accountDeletion.it(
	"alice deletes her account with her password and lands on the marketing home",
	[],
	function* ({ deletesAccount, heading, route, settle }) {
		yield* settle();
		expect(yield* heading()).toBe("Your account");

		yield* deletesAccount(ALICE_PASSWORD);

		yield* outcomes([
			["address", route, "/"],
			["page", heading, "[Placeholder] Your app"],
		]);
	},
);
