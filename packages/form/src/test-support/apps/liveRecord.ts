import { Schema } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { colourPicker } from "#test/apps/colourPicker.ts";
import { liveChoices } from "#test/apps/liveChoices.ts";
import { Id } from "#test/apps/studio.ts";
import { shows } from "#test/page/formStory.ts";
import type { Content } from "#test/page/openForm.ts";
import { form } from "#ui/form.ts";
import { from } from "#ui/from.ts";

const Tag = Schema.Struct({
	colour: Schema.NullOr(Schema.Literals(["red", "blue"])),
	id: Id,
	muscle: Schema.NullOr(Schema.Literals(["legs", "back"])),
	room: Schema.NullOr(Schema.String),
	title: Schema.String,
});
export const TAG: typeof Tag.Type = { colour: null, id: "1", muscle: null, room: "Hall", title: "A" };

// The page reads the title from the server, so a newer one may come in the moment in which something else happens.
export function liveRecord(savesItself: boolean) {
	const live = liveChoices();
	const page = shows((server) => {
		live.answers("title", TAG.title);
		const Form = form(server.saves(Tag), (tag, { autosave, save }) => [
			tag.title("Title"),
			tag.muscle("Muscle"),
			tag.room(
				"Room",
				from(live.of(tag.muscle.value ?? "any"), (all) => all.map((name) => [name, name])),
			),
			tag.colour.draw("Colour", colourPicker),
			savesItself ? autosave() : save(),
		]);
		const Live = part("LiveTag", {
			queries: () => ({ title: live.of("title") }),
			view: (h, { title }) => Form(h, { ...TAG, title: title[0] ?? "" }),
		});
		return (h) => trusted<ReturnType<Content>>(Live(h));
	});
	return { live, page };
}
