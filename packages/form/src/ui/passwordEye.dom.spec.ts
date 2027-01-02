import { Schema } from "effect";
import { expect } from "vitest";
import { forms, refuses, shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Passwords = Schema.Struct({ current: Schema.Redacted(Schema.String), next: Schema.Redacted(Schema.String) });
const passwords = shows((server) => {
	const Form = form(server.saves(Passwords), (own, { save }) => [
		own.current("Current password", { autocomplete: "current-password" }),
		own.next("New password", { autocomplete: "new-password" }),
		save("Change password"),
	]);
	return (h) => Form(h);
});

forms.it("the eye shows what she typed in its own field, keeps it, and hides it again", [passwords], function* ({ passwordBoxes, presses, types }) {
	yield* types("Current password", "old horse");
	yield* types("New password", "correct horse");
	expect(passwordBoxes()).toStrictEqual({ "Current password": "hidden", "New password": "hidden" });

	yield* presses("Show current password");
	expect(passwordBoxes()).toStrictEqual({ "Current password": "old horse", "New password": "hidden" });

	yield* presses("Hide current password");
	expect(passwordBoxes()).toStrictEqual({ "Current password": "hidden", "New password": "hidden" });
});

forms.it(
	"a password that she looked at is hidden once it is sent, also when the server refuses it",
	[passwords, refuses("current", "That is not your password")],
	function* ({ passwordBoxes, presses, types }) {
		yield* types("Current password", "old horse");
		yield* types("New password", "correct horse");
		yield* presses("Show current password");
		yield* presses("Change password");

		expect(passwordBoxes()).toStrictEqual({ "Current password": "hidden", "New password": "hidden" });
	},
);
