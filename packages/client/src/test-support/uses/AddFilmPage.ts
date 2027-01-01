// Both: CatalogSearch.tsx sits in ListPage.tsx, which opens the match. So one answer changes the part and is told to the page.
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";

const Told = UiSchema.TaggedEnum({ Matched: { title: Schema.String } });

// The phone taps, and no answer comes of it.
const LightTap = Command.make("LightTap", {}, () => Effect.void);

const AddFilm = part("AddFilm", {
	events: Told,
	state: { added: false },
	view: (h, { added, set }) =>
		added
			? h.p("Added.")
			: Button(h, "Add Up", {
					onDone: ({ title }) => set({ added: true }, Told.Matched({ title }), LightTap.make({})),
					runs: send(api.items.addFromCatalog, { catalogId: "up", sayYes: true }),
				}),
});

export const AddFilmPage = page("/add", {
	state: { match: "" },
	title: "Add",
	view: (h, { match, set, title }) =>
		h.main(h.h1(title), AddFilm(h, { onEmit: { Matched: ({ title: film }) => set({ match: film }) } }), match !== "" && h.p(`Matched ${match}`)),
	who: "signedIn",
});
