import { Schema } from "effect";
import { expect } from "vitest";
import { Day } from "@shivaedev/identity/day.ts";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const euros = Object.assign((cents: number) => `€${cents / 100}`, { currency: "EUR" });
const club = shows((server) => {
	const Member = Schema.Struct({
		email: Schema.String.check(Schema.isPattern(/@.+\./u, { message: "Enter an email address" })),
		feeCents: Schema.NullOr(Schema.Int),
		role: Schema.Literals(["coach", "member"]),
		since: Day,
	});
	const Form = form(server.saves(Schema.Struct({ members: Schema.Array(Member) })), (row, { save }) => [
		row.members.fromFile("Your list", (member) => [
			member.email("Email"),
			member.feeCents("Fee", euros),
			member.role("Role", { coach: "Coach", member: "Member" }),
			member.since("Member since"),
		]),
		save("Add members"),
	]);
	return (h) => Form(h);
});

forms.it(
	"the template says what goes into each column, and what she writes below its headings comes in",
	[club],
	function* ({ chooses, downloaded, got, presses, text }) {
		yield* presses("Download a template");
		const [hints = [], headings = []] = (yield* downloaded()) ?? [];
		expect(hints.slice(0, 4)).toStrictEqual([
			"Enter an email address",
			"Write an amount in EUR with at most 2 decimals, or leave it empty",
			"Write one of Coach, Member",
			"Write the day as 2026-12-31",
		]);

		yield* chooses("Your list", "filled.csv", hints.join(";"), headings.join(";"), "ada@example.org;12,50;coach;2026-04-25;Looks right");
		expect(text()).not.toContain("Stays in the file");
		yield* presses("Add members");

		expect(got()).toStrictEqual([{ members: [{ email: "ada@example.org", feeCents: 1250, role: "coach", since: "2026-04-25" }] }]);
	},
);
