import { Schema } from "effect";
import type { Html } from "effect/ui/html";
import { type Day, Days } from "@shivaedev/identity/day.ts";
import type { Saves } from "#test/apps/exercise.ts";
import { form } from "#ui/form.ts";

declare const h: Html.H<never>;
declare const today: Day;
declare const zones: unknown;
declare function saves<F extends Schema.Struct.Fields>(fields: F): Saves<Schema.Struct<F>>;

// What a field of `Schema.Any` means nobody knows, so each message about it says that and not that it is a span of days or a yes or no.
const Workout = form(saves({ id: Schema.String, title: Schema.String, zones: Schema.Any }), (workout, { autosave }) => [
	workout.title("Title"),
	autosave(),
]);
Workout(h, { id: "a", title: "Run", zones });
// @ts-expect-error The page hands in what the form doesn't ask for.
Workout(h, { id: "a", title: "Run" });
// @ts-expect-error The span beside it still needs its two presses.
form(saves({ days: Days, zones: Schema.Any }), (loan, { autosave }) => [loan.days("When", { taken: [], today }), autosave()]);
form(saves({ from: Schema.Any, items: Schema.Array(Schema.Any), maybe: Schema.optional(Schema.Any), to: Schema.Any }), (any, { save }) => [
	save(),
	// @ts-expect-error No control fits it, also not the calendar.
	any.from("From"),
	// @ts-expect-error No control fits a list of them.
	any.items("Items"),
	// @ts-expect-error No control fits it, also not a switch.
	any.maybe("Maybe"),
	any.to.draw("To", ({ h: inside }) => inside.p("its own control")),
]);
form(saves({ rows: Schema.Array(Schema.Struct({ note: Schema.Any, title: Schema.String })) }), (list, { save }) => [
	save(),
	// @ts-expect-error A cell of the file can't be anything.
	list.rows.fromFile("File", (row) => [row.title("Title"), row.note("Note")]),
]);

// A field that the model no longer has is told where the payload takes it, and not once more by every form that shows it.
class Model extends Schema.Class<Model>("Model")({ heading: Schema.String }) {}
// @ts-expect-error The field has another name now.
const renamed = saves({ id: Schema.String, title: Model.fields.title });
const Renamed = form(renamed, (note, { save }) => [note.title("Title", { placeholder: "Something to remember" }), save("Save")]);
Renamed(h, { id: "a" });
