import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { emailedLinks } from "#test-support/emailedLinks.ts";

emailedLinks.it(
	"carol opens her account page, signs up on the way, and the form and the link in her email both lead to it",
	[],
	function* ({ click, enter, opensEmailedLink, route, settle, visits }) {
		yield* visits("/account");
		yield* click({ name: "Create an account", role: "button" });
		yield* enter({ label: "Name" }, "Carol");
		yield* enter({ label: "Email" }, "carol@app.test");
		yield* enter({ label: "Password" }, "a-good-password");
		yield* click({ name: "Create account", role: "button" });
		yield* settle();

		yield* outcomes([
			["the page after the form", () => route(), "/account"],
			["where the link leads", () => opensEmailedLink(), "/account"],
			["the page after the link", () => route(), "/account"],
		]);
	},
);
