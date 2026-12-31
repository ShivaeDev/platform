import { expect } from "vitest";
import { emailedLinks } from "#test-support/emailedLinks.ts";

emailedLinks.it(
	"alice, who forgot her password, chooses a new one through the link in her email and signs in with it",
	[],
	function* ({ click, enter, heading, opensEmailedLink, settle, visits }) {
		yield* settle();
		yield* click({ name: "Forgot your password?", role: "link" });
		yield* settle();
		yield* enter({ label: "Email" }, "alice@app.test");
		yield* click({ name: "Send reset link", role: "button" });
		yield* settle();
		yield* opensEmailedLink();
		yield* enter({ label: "New password" }, "a-new-password");
		yield* click({ name: "Save password", role: "button" });
		yield* settle();
		yield* click({ name: "Sign in", role: "link" });
		yield* settle();
		yield* enter({ label: "Email" }, "alice@app.test");
		yield* enter({ label: "Password" }, "a-new-password");
		yield* click({ name: "Sign in", role: "button" });
		yield* settle();
		yield* visits("/account");

		expect(yield* heading()).toBe("Your account");
	},
);
