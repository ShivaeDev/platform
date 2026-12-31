import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { Story } from "effect/ui/testing";
import { formCore } from "#effectui/infer/formCore.ts";

const Payload = Schema.Struct({ amount: Schema.NullOr(Schema.Int), title: Schema.Trim.check(Schema.isNonEmpty({ message: "Enter a title" })) });
const { Form, Message, Save } = formCore("Form", Payload as never, (input) => Effect.succeed(input), { startsOver: true });

it("loses no typed text and sends one save at a time, in every order", () => {
	const typed = (value: string) => Message.Changed({ field: "title", value });
	const found = Story.explore(
		Form,
		{ row: {} },
		{
			commands: [[Save, { success: ({ input }) => [Message.Saved({ value: input }), Message.Refused({ message: "offline" })] }]],
			depth: 20,
			invariant: (story) => story.pending.length <= 1 && (story.model.sent !== null) === (story.pending.length === 1),
			messages: [typed(""), typed("milk"), typed("bread"), Message.Submitted()],
			transition: ({ after, before, message }) =>
				message._tag !== "Saved" || before.values["title"] === before.sent?.["title"] || after.values["title"] === before.values["title"],
		},
	);
	expect(found.closed).toBe(true);
});
