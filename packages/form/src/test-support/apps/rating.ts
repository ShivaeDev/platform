import { Schema } from "effect";
import type { Saves } from "#test/apps/exercise.ts";
import { form } from "#ui/form.ts";

export const Rating = Schema.Struct({
	itemId: Schema.String,
	note: Schema.Trim.check(Schema.isMaxLength(500)),
	stars: Schema.Int.check(Schema.isBetween({ maximum: 5, minimum: 1 })),
});

// Both's rating of a film, with the stars it draws itself.
export function ratingForm(rate: Saves<typeof Rating, typeof Rating.Type>) {
	return form(rate, (rating, { h, save }) => [
		rating.stars.draw("Your rating", (stars) =>
			h.div.children(
				[1, 2, 3, 4, 5].map((each) =>
					stars.pick(h.label, each, each === 1 ? "1 star" : `${each} stars`).children(each <= (stars.value ?? 0) ? "★" : "☆"),
				),
			),
		),
		rating.note("Your note", { placeholder: "What stayed with you?" }),
		save("Save rating"),
	]);
}
