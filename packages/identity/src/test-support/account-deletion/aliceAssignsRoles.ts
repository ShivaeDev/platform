import { promotedToAdmin } from "#server/better-auth/test-support/accountDeletion.ts";
import { accountDeletion } from "#test/account-deletion/story.ts";

export const aliceAssignsRoles = accountDeletion.trait("data", "alice is an admin too, so she can also assign roles", (engine) =>
	promotedToAdmin(engine.people.get("alice")?.id ?? ""),
);
