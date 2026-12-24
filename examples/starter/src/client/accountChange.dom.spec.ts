import { expect } from "vitest";
import { ALICE_PASSWORD, account } from "#test-support/account.ts";
import { emailedLinks } from "#test-support/emailedLinks.ts";

account.it("alice gives herself another name and reads it on her account page", [], function* ({ accountRows, click, enter, settle, sync }) {
	yield* settle();
	yield* click({ name: "Name", role: "button" });
	yield* enter({ label: "Name" }, "Alice Liddell");
	yield* click({ name: "Save name", role: "button" });
	yield* settle();
	yield* sync();

	expect((yield* accountRows())[0]).toBe("Name: Alice Liddell");
});

emailedLinks.it(
	"alice's email changes once her old address has approved it and the new one has confirmed it, and a wrong password sends nothing",
	[],
	function* ({ accountRows, click, controlTexts, enter, opensEmailedLink, settle, sync }) {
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
		expect((yield* accountRows())[1]).toBe("Email: alice@app.test, Confirmed");
		yield* opensEmailedLink();
		yield* sync();

		expect((yield* accountRows())[1]).toBe("Email: liddell@app.test, Confirmed");
	},
);
