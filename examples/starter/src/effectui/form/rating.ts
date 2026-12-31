import { Schema } from "effect";
import type { Saves } from "#effectui/form/exercises.ts";
import { form } from "#effectui/form/form.ts";

// Both's rating of a film, copied from its `verdicts/model.ts`, with the stars it draws itself.
export const Rating = Schema.Struct({
	itemId: Schema.String,
	note: Schema.Trim.check(Schema.isMaxLength(500)),
	stars: Schema.Int.check(Schema.isBetween({ maximum: 5, minimum: 1 })),
});
const STAR = "has-focus-visible:ring-ring/50 relative cursor-pointer text-2xl has-focus-visible:ring-[3px]";

export const ratingForm = (rate: Saves<typeof Rating, typeof Rating.Type>) =>
	form(rate, (rating, { h, save }) => [
		rating.stars.draw("Your rating", (stars) =>
			h.div
				.class("flex gap-1")
				.children(
					[1, 2, 3, 4, 5].map((each) =>
						stars.pick(h.label.class(STAR), each, each === 1 ? "1 star" : `${each} stars`).children(each <= (stars.value ?? 0) ? "★" : "☆"),
					),
				),
		),
		rating.note("Your note", { placeholder: "What stayed with you?" }),
		save("Save rating"),
	]);

// Both's shopping list: the box stands on the list, so its words are only heard.
export const Entry = Schema.Struct({ listId: Schema.String, name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(120)) });
export const entryForm = (add: Saves<typeof Entry, typeof Entry.Type>) =>
	form(add, (entry, { row, save }) => [row(entry.name("Add to the list", { label: "hidden", placeholder: "What do you need?" }), save("Add"))]);

export const SignIn = Schema.Struct({ email: Schema.NonEmptyString, password: Schema.Redacted(Schema.NonEmptyString) });
export const signInForm = (enter: Saves<typeof SignIn, null>) =>
	form(enter, (who, { save }) => [
		who.email("Email", { autocomplete: "email" }),
		who.password("Password", { autocomplete: "current-password" }),
		save("Sign in"),
	]);
