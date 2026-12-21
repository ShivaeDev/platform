import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { Jobs } from "#Jobs.ts";
import { payloadPrivacy } from "#test/payloadPrivacy.ts";
import { Users } from "#Users.ts";

payloadPrivacy.it(
	"the admin operations mask whom they change and the list cursors they are sent, but keep the role they give",
	[],
	function* ({ maskedPayloadFields }) {
		yield* outcomes([
			["change role", () => maskedPayloadFields(Users, "changeRole", ["role", "userId"]), ["userId"]],
			["delete user", () => maskedPayloadFields(Users, "delete", ["userId"]), ["userId"]],
			["list users", () => maskedPayloadFields(Users, "list", ["cursor", "limit"]), ["cursor"]],
			["running jobs", () => maskedPayloadFields(Jobs, "running", ["cursor", "limit", "queue"]), ["cursor"]],
		]);
	},
);
