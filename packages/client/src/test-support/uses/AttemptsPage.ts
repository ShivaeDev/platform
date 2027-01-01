// What a person or an author of an app may do and nobody had tried. `/attempts/<name>` shows one.
import { Schema } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Input } from "@shivaedev/kit/Input.ts";
import { Count, Last, More, Outcome, Week } from "#test/uses/attempts/aboutPeople.ts";
import { Fresh, RowOf, Stars, Throws } from "#test/uses/attempts/pressing.ts";
import { Counted, HearsEarly, LeavesStarts, NewsStarts, SeenStarts, ToldStarts } from "#test/uses/attempts/starting.ts";

export const AttemptsPage = page("/attempts/:which", {
	params: { which: Schema.String },
	state: { more: false, person: "cleo", typed: "" },
	title: "Attempts",
	view: (h, { more, params: { which }, person, set, title, typed }) =>
		h.main(
			h.h1(title),
			which === "seen" && SeenStarts(h),
			which === "leaves" && LeavesStarts(h),
			which === "told" && ToldStarts(h),
			which === "news" && NewsStarts(h),
			which === "early" && HearsEarly(h),
			which === "counted" && Counted(h),
			which === "week" && Week(h, { more, person }),
			which === "outcome" && Outcome(h, { more, person }),
			which === "more" && More(h, { more, person }),
			which === "neighbours" && [Count(h, { person }), Last(h, { person, words: "first" })],
			which === "stars" && Stars(h),
			which === "throws" && Throws(h),
			which === "fresh" && Fresh(h),
			which === "rows" && [
				Input(h, "Page words")
					.value(typed)
					.on("input", ({ value }) => set({ typed: value })),
				h.ul.children(Array.from({ length: 300 }, (_, at) => RowOf(h, { id: `row ${at}`, key: `${at}` }))),
			],
			Button(h, "Dan").on("click", set({ person: "dan" })),
			Button(h, "More").on("click", set({ more: true })),
		),
	who: "signedIn",
});
