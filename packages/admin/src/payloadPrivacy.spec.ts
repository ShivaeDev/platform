import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { payloadPrivacy } from "#test/payloadPrivacy.ts";
import { Users } from "#Users.ts";

payloadPrivacy.it(
	"the role change and deletion audit logs keep who acted, the role given and the changed user's targetId under their operations' redaction policy",
	[],
	function* ({ maskedLogFields }) {
		yield* outcomes([
			["change role", () => maskedLogFields(Users, "changeRole", ["actorId", "changedAt", "role", "targetId"]), []],
			["delete user", () => maskedLogFields(Users, "delete", ["actorId", "deletedAt", "targetId"]), []],
		]);
	},
);
