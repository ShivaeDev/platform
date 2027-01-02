import { Schema } from "effect";
import { expect } from "vitest";
import { forms, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Comment = Schema.Struct({ text: Schema.NonEmptyString.check(Schema.isMaxLength(2000)) });
const commentPage = shows((server) => {
	const Form = form(server.saves(Comment), (comment, { save }) => [
		comment.text("Comment", {
			enter: "saves",
			suggests: [
				["@ada", "Ada Lovelace"],
				["@grace", "Grace Hopper"],
			],
		}),
		save("Send"),
	]);
	return (h) => Form(h);
});
for (const words of ["Thanks @Ada.", "Thanks @Ada!", "Where is @Ada?", "@ada, @Grace:"]) {
	forms.it(`Enter sends "${words}" as it stands`, [commentPage], function* ({ got, pressesKeyIn, writesAtCaret }) {
		yield* writesAtCaret("Comment", words);
		yield* pressesKeyIn("Comment", "Enter");
		expect(got()).toStrictEqual([{ text: words }]);
	});
}
forms.it("who takes a name and writes on at once gets both", [commentPage], function* ({ takesAndWrites, value, writesAtCaret }) {
	yield* writesAtCaret("Comment", "Ask @ad");
	yield* takesAndWrites("h");
	expect(value({ label: "Comment" })).toBe("Ask @ada h");
});
