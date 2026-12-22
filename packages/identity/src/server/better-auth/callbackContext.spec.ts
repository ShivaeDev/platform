import { expect } from "vitest";
import { mintedSession, organizationRule, policyWaits, signInPolicy } from "#test/sign-in-policy/story.ts";

const callbacks = {
	"new-user validation": [],
	"session creation": [mintedSession("bob")],
};

for (const [callback, sessions] of Object.entries(callbacks)) {
	signInPolicy.it(
		`cancelling a GitHub sign-in interrupts the waiting policy in Better Auth's ${callback} callback`,
		[organizationRule, ...sessions, policyWaits],
		function* ({ cancelSignIn, cancelledSignInPolicy }) {
			yield* cancelSignIn("bob");

			expect(yield* cancelledSignInPolicy()).toBe("interrupted");
		},
	);
}
