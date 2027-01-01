import { Effect, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { contractOf } from "@shivaedev/client/ui/runningApp.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { PersonalTokens } from "@shivaedev/identity/generated/PersonalTokens.ts";
import { PersonalTokenFields } from "@shivaedev/identity/PersonalTokenFields.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { copied } from "#client/ui/copied.ts";

const createToken = {
	name: "Mcp.createToken",
	payload: Schema.Struct({ name: PersonalTokenFields.fields.name }),
	run: Effect.fnUntraced(function* (input: { readonly name: string }) {
		return yield* (yield* contractOf(PersonalTokens)).create.run(input);
	}),
};

const NewToken = form(createToken, (token, { save }) => [token.name("Name of the program"), save("Create token")]);

const Created = Schema.Struct({ name: Schema.String, value: Schema.String });
const Message = UiSchema.TaggedEnum({ Made: { created: Created } });

function told(h: Html.H<typeof Message.Type>, { name, value }: typeof Created.Type) {
	return h.p.key(value).style({ marginBlock: "1rem 0" }).children(`The token for ${name}. Copy it now, because it is not shown again.`);
}

// Back must not show the token again, and neither the history of the browser nor the page it keeps for the next start may hold it.
export const NewPersonalToken = Html.component({
	message: Message,
	model: Schema.Struct({ created: Schema.NullOr(Created) }),
	name: "NewPersonalToken",
	restore: false,
}).make({
	init: () => ({ created: null }),
	update: { Made: ($, { created }) => $.set({ created }) },
	view: (h, { created }) =>
		Stack(h).children(
			h.div(
				NewToken(h, { onDone: (value) => Message.Made({ created: value }) }),
				// A screen reader only tells what comes into a status that was there before.
				h.div.attr("role", "status").children(created !== null && told(h, created)),
			),
			created !== null && h.div.key(created.value).attr("data-shown-once", "").children(copied(h, created.value)),
		),
});
