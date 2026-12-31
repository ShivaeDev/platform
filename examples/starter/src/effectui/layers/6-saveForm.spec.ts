import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { Story } from "effect/ui/testing";
import { saveForm } from "#effectui/saveForm.ts";
import { messageOf, shown } from "./shown.ts";

const Title = Schema.Trim.check(Schema.isNonEmpty({ message: "Enter a title" }));
const { Form, Message, Save } = saveForm("Form", { run: (input: { readonly title: string }) => Effect.succeed(input) }, {
	fields: { title: Title },
	input: ({ title }) => ({ title }),
	startsOver: true,
});

it("loses no typed text and sends one save at a time, in every order", () => {
	const started = performance.now();
	const typed = (value: string) => Message.Changed({ field: "title", value });
	const thrown = messageOf(() => {
		const found = Story.explore(Form, { fixed: null, values: { title: "" } }, {
			commands: [[Save, { success: ({ values }: { readonly values: { readonly title?: string } }) => [Message.Saved({ value: { title: values.title ?? "" } }), Message.Refused({ message: "offline" })] }]],
			depth: 20,
			invariant: (story) => story.pending.length <= 1 && (story.model.sent !== null) === (story.pending.length === 1),
			messages: [typed(""), typed("milk"), typed("bread"), Message.Submitted()],
			// A save that comes back never takes away text typed since.
			transition: ({ after, before, message }) => message._tag !== "Saved" || before.form.values.title === before.sent?.title || after.form.values.title === before.form.values.title,
		});
		shown("explore-saveForm", { ...found, ms: Math.round(performance.now() - started) });
		expect(found.closed).toBe(true);
	});
	expect(thrown).toBe("nothing was thrown");
});
