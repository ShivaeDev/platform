import { expect } from "vitest";
import { passwordReset } from "#test-support/passwordReset.ts";

passwordReset.it(
	"alice sets a new password through the link in her password reset email, reads at the field that her first one is too short, and signs in with the second",
	[],
	function* ({ asksForPasswordReset, click, controlTexts, enter, heading, opensEmailedLink, settle, visits }) {
		yield* asksForPasswordReset();
		yield* opensEmailedLink();
		yield* enter({ label: "New password" }, "short");
		yield* click({ name: "Change password", role: "button" });
		yield* settle();
		expect(yield* controlTexts("[role=alert]")).toStrictEqual(["Choose a longer password."]);

		yield* enter({ label: "New password" }, "a-new-password");
		yield* click({ name: "Change password", role: "button" });
		yield* settle();
		expect(yield* controlTexts("[role=status]")).toStrictEqual(["Password changed. Sign in"]);

		yield* visits("/account");
		expect(yield* heading()).toBe("Sign in");
		yield* enter({ label: "Email" }, "alice@app.test");
		yield* enter({ label: "Password" }, "a-new-password");
		yield* click({ name: "Sign in", role: "button" });
		yield* settle();

		expect(yield* heading()).toBe("Your account");
	},
);
