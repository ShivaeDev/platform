// Marginalia, client/coaching/Roster.tsx. One of two views of the same people. Marginalia draws such a bar 35 times.
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Choices } from "#Choices.ts";

const View = Schema.Literals(["rows", "week"]);
const VIEWS = [
	["rows", "List"],
	["week", "7 days"],
] as const;
const Message = UiSchema.TaggedEnum({ Chose: { view: View } });

export const Roster = Html.component({
	message: Message,
	model: Schema.Struct({ view: View }),
	name: "Roster",
	props: Schema.Struct({ people: Schema.Array(Schema.String) }),
}).make({
	init: () => ({ view: "rows" }),
	update: { Chose: ($, { view }) => $.set({ view }) },
	view: (h, { view }) =>
		h.main(
			h.h1("Clients"),
			Choices(h, "View", VIEWS, { onPick: (next) => Message.Chose({ view: next }), value: view }),
			view === "rows" ? h.ul.children(h.props.people.map((name) => h.li.key(name).children(name))) : h.p("The last 7 days"),
		),
});
