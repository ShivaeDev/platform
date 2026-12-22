import { Effect, Schema } from "effect";
import { formStories } from "#test/formStories.ts";

const RequiredFields = Schema.Struct({
	code: Schema.String.check(Schema.isMinLength(3)),
	name: Schema.NonEmptyString,
	role: Schema.NonEmptyString,
	slug: Schema.String.check(Schema.isNonEmpty({ message: "Choose a slug" })),
});

export const required = formStories(() => RequiredFields, {
	config: () => ({ initialValues: { code: "ab", name: "", role: "", slug: "" }, onSubmit: Effect.succeed }),
	support: () => undefined,
	verbs: () => ({}),
});
