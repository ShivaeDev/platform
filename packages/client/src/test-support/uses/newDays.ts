// Marginalia, a new training day: src/modules/training/client/NewDaySheet.tsx; in Meander's CMS NewLooseEndPage.tsx does the same. What was made
// opens on its own page, whose address needs the answer.
import { Schema } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";

const PICKS = ["Upper", "Lower"];

export const NewDayPage = page("/new-day", {
	title: "New day",
	view: (h, { goTo, title }) =>
		h.main(
			h.h1(title),
			PICKS.map((name) =>
				Button(h, name, {
					onDone: (day) => goTo(`/days/${day.id}?new=${day.name}`, { instead: true }),
					runs: send(api.training.createDay, { name }),
				}).key(name),
			),
		),
	who: "signedIn",
});

export const DayPage = page("/days/:id", {
	search: { new: Schema.optional(Schema.String) },
	title: "Day",
	view: (h, { params: { id }, search }) =>
		h.main(h.h1(`Day ${id}`), search.new !== undefined && h.p(`${search.new} is new. Add its first exercise.`)),
	who: "signedIn",
});
