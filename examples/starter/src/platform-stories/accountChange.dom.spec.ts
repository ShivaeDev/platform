import { expect } from "vitest";
import { account } from "#platform-stories/test-support/account.ts";
import { ALICE_PASSWORD } from "#test-support/alicePassword.ts";
import { emailedLinks } from "#test-support/emailedLinks.ts";

const ROWS = "section button[aria-label]";

account.it("alice gives herself another name and reads it on her account page", [], function* ({ click, controlTexts, enter, settle, sync }) {
	yield* settle();
	yield* click({ name: "Name", role: "button" });
	yield* enter({ label: "Name" }, "Alice Liddell");
	yield* click({ name: "Save name", role: "button" });
	yield* settle();
	yield* sync();

	expect((yield* controlTexts(ROWS))[0]).toBe("NameAlice Liddell");
});

emailedLinks.it(
	"alice's email changes once her old address has approved it and the new one has confirmed it, and a wrong password sends nothing",
	[],
	function* ({ click, controlTexts, enter, heading, notices, opensEmailedLink, settle, visits }) {
		yield* settle();
		yield* enter({ label: "Email" }, "alice@app.test");
		yield* enter({ label: "Password" }, ALICE_PASSWORD);
		yield* click({ name: "Sign in", role: "button" });
		yield* settle();

		yield* click({ name: "Email", role: "button" });
		yield* enter({ label: "New email" }, "liddell@app.test");
		yield* enter({ label: "Current password" }, "not-her-password");
		yield* click({ name: "Send approval link", role: "button" });
		yield* settle();
		expect(yield* controlTexts("[role=alert]")).toStrictEqual(["The password is incorrect."]);

		yield* enter({ label: "Current password" }, ALICE_PASSWORD);
		yield* click({ name: "Send approval link", role: "button" });
		yield* settle();
		yield* opensEmailedLink();
		expect(yield* heading()).toBe("Change approved");
		yield* click({ name: "Continue", role: "button" });
		yield* settle();
		expect((yield* controlTexts(ROWS))[1]).toBe("Emailalice@app.testConfirmed");
		yield* opensEmailedLink();
		expect(yield* notices()).toStrictEqual(["Email confirmed"]);
		yield* visits("/account");

		expect((yield* controlTexts(ROWS))[1]).toBe("Emailliddell@app.testConfirmed");
	},
);
