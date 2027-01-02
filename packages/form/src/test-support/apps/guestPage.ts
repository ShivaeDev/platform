import { Schema } from "effect";
import { shows } from "#test/page/formStory.ts";
import { form } from "#ui/form.ts";

const Team = Schema.Struct({ id: Schema.String, may: Schema.Record(Schema.String, Schema.String) });
type Team = typeof Team.Type;
export const team: Team = { id: "team", may: { admin: "All", guest: "Reads" } };

// The page names one key of a table that holds more of them.
export function guestPage(...records: readonly Team[]) {
	return shows((server) => {
		const Form = form(server.saves(Team), (fields, { h, save, set }) => [
			fields.may.each("May", [["guest", "Guest"]]),
			h.button
				.attr("type", "button")
				.on("click", set({ may: { guest: "Writes" } }))
				.children("Let guests write"),
			save("Save"),
		]);
		return (h, turn) => Form(h, records[Math.min(turn, records.length - 1)] ?? team);
	});
}

const May = Schema.Literals(["read", "write"]);
const Rights = Schema.Struct({ id: Schema.String, may: Schema.Record(Schema.String, Schema.NonEmptyArray(May)) });
export const rightsPage = shows((server) => {
	const Form = form(server.saves(Rights), (fields, { save }) => [
		fields.may.each(
			"May",
			[
				["admin", "Admin"],
				["guest", "Guest"],
			],
			{ read: "Read", write: "Write" },
		),
		save("Save"),
	]);
	return (h) => Form(h, { id: "team", may: { admin: ["read", "write"], guest: ["read"] } });
});
