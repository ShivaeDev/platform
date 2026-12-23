import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { emailedLinks } from "#test-support/emailedLinks.ts";

for (const [arrival, leadsTo] of [
	["/account", "/account"],
	["/sign-in?returnTo=https://evil.example/", "/"],
	["/sign-in?returnTo=//evil.example/", "/"],
	["/sign-in?returnTo=/\\evil.example/", "/"],
] as const) {
	emailedLinks.it(
		`carol opens ${arrival}, signs up on the way, and the form and the link in her email both lead to ${leadsTo}`,
		[],
		function* ({ click, enter, opensEmailedLink, route, settle, visits }) {
			yield* visits(arrival);
			yield* click({ name: "Create an account", role: "button" });
			yield* enter({ label: "Name" }, "Carol");
			yield* enter({ label: "Email" }, "carol@app.test");
			yield* enter({ label: "Password" }, "a-good-password");
			yield* click({ name: "Create account", role: "button" });
			yield* settle();

			yield* outcomes([
				["the page after the form", () => route(), leadsTo],
				["where the link leads", () => opensEmailedLink(), leadsTo],
				["the page after the link", () => route(), leadsTo],
			]);
		},
	);
}
