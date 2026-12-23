import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { foundationAdmin, signedInAs } from "#test-support/admin/foundation.ts";

foundationAdmin.it(
	"an admin reads who has an account and how the jobs are doing, a user is refused both and a visitor is told to sign in",
	[signedInAs("operator", "admin"), signedInAs("alice", "user")],
	function* ({ jobHealth, queues, users }) {
		yield* outcomes([
			["users for the operator", () => users("operator"), ["alice@app.test", "operator@app.test"]],
			["users for alice", () => users("alice"), "failed with forbidden"],
			["users for a visitor", () => users("visitor"), "failed with unauthorized"],
			["job health for the operator", () => jobHealth("operator"), { active: 0, failed: 0 }],
			["queues for the operator", () => queues("operator"), expect.arrayContaining(["email.auth-emails", "sweep-expired-auth-sessions"])],
			["job health for alice", () => jobHealth("alice"), "failed with forbidden"],
			["job health for a visitor", () => jobHealth("visitor"), "failed with unauthorized"],
		]);
	},
);
