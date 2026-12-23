import { expect } from "vitest";
import { emailedLinks } from "#test-support/emailedLinks.ts";

const LINK_SENT = "If an account uses that email, a link to choose a new password is on its way. It works for one hour.";

emailedLinks.it(
	"alice, who forgot her password, asks for a link on the sign-in page, reads at the field that her first new password is too short, and signs in with the second",
	[],
	function* ({ click, controlTexts, enter, heading, opensEmailedLink, settle, visits }) {
		yield* settle();
		yield* click({ name: "Forgot your password?", role: "link" });
		yield* settle();
		yield* enter({ label: "Email" }, "alice@app.test");
		yield* click({ name: "Send reset link", role: "button" });
		yield* settle();
		expect(yield* controlTexts("[role=status]")).toStrictEqual([LINK_SENT]);

		yield* opensEmailedLink();
		yield* enter({ label: "New password" }, "short");
		yield* click({ name: "Change password", role: "button" });
		yield* settle();
		expect(yield* controlTexts("[role=alert]")).toStrictEqual(["Choose a longer password."]);

		yield* enter({ label: "New password" }, "a-new-password");
		yield* click({ name: "Change password", role: "button" });
		yield* settle();
		expect(yield* controlTexts("[role=status]")).toStrictEqual(["Password changed. Sign in"]);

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

emailedLinks.it(
	"alice opens a password link that is spent, reads so, and changes her password through a new one",
	[],
	function* ({ click, controlTexts, enter, opensEmailedLink, settle, visits }) {
		yield* visits("/reset-password?token=from-an-old-email");
		yield* enter({ label: "New password" }, "a-new-password");
		yield* click({ name: "Change password", role: "button" });
		yield* settle();
		expect(yield* controlTexts("[role=alert]")).toStrictEqual(["This link has expired, was already used or is incomplete."]);

		yield* click({ name: "Send a new link", role: "link" });
		yield* settle();
		yield* enter({ label: "Email" }, "alice@app.test");
		yield* click({ name: "Send reset link", role: "button" });
		yield* settle();
		yield* opensEmailedLink();
		yield* enter({ label: "New password" }, "a-new-password");
		yield* click({ name: "Change password", role: "button" });
		yield* settle();

		expect(yield* controlTexts("[role=status]")).toStrictEqual(["Password changed. Sign in"]);
	},
);
