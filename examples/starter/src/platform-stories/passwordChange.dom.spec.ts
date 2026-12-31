import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { account } from "#platform-stories/test-support/account.ts";
import { ALICE_PASSWORD } from "#test-support/alicePassword.ts";

account.it(
	"alice changes her password on her account page, and after a sign-out only the new one lets her in",
	[],
	function* ({ click, controlTexts, enter, heading, route, settle }) {
		yield* settle();
		yield* click({ name: "Password", role: "button" });
		yield* enter({ label: "Current password" }, ALICE_PASSWORD);
		yield* enter({ label: "New password" }, "a-new-password");
		yield* click({ name: "Change password", role: "button" });
		yield* settle();
		expect(yield* heading()).toBe("Your account");
		yield* click({ name: "Close", role: "button" });

		yield* click({ name: "Menu", role: "button" });
		yield* click({ name: "Sign out", role: "button" });
		yield* settle();
		yield* click({ name: "Sign in", role: "link" });
		yield* settle();
		yield* enter({ label: "Email" }, "alice@app.test");
		yield* enter({ label: "Password" }, ALICE_PASSWORD);
		yield* click({ name: "Sign in", role: "button" });
		yield* settle();
		yield* outcomes([
			["message", () => controlTexts(".kit-error"), ["The email address or the password is incorrect."]],
			["menu for a visitor", () => controlTexts("nav"), []],
		]);

		yield* enter({ label: "Password" }, "a-new-password");
		yield* click({ name: "Sign in", role: "button" });
		yield* settle();
		expect(yield* route()).toBe("/");
	},
);
