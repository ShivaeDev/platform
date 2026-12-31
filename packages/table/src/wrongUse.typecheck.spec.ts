import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Table } from "#Table.ts";

interface Task {
	readonly done: boolean;
	readonly due: Date | null;
	readonly id: string;
	readonly state: "late" | "open";
	readonly title: string;
}
const TASKS: readonly Task[] = [];
const JOBS = [{ ms: 12, name: "Lint" }];
const Message = UiSchema.TaggedEnum({ Chose: { ids: Schema.Array(Schema.String) } });
const Other = UiSchema.TaggedEnum({ Dropped: { ids: Schema.Array(Schema.String) } });

export const Wrong = Html.component({ message: Message, model: Schema.Null, name: "Wrong" }).make({
	init: () => null,
	update: { Chose: () => null },
	view: (h) =>
		h.main(
			// @ts-expect-error A table says what it shows.
			Table(h, TASKS, {}, (column) => [column.title("Title")]),
			// @ts-expect-error Ticked rows need an id.
			Table(h, JOBS, { label: "Jobs", ticked: (jobs) => `${jobs.length}` }, () => []),
			Table(h, TASKS, { label: "Tasks" }, (column) => [
				// @ts-expect-error The rows have no such field.
				column.titel("Title"),
				// @ts-expect-error A moment needs words.
				column.due("Due"),
				// @ts-expect-error So does each value of a union.
				column.state("State"),
				// @ts-expect-error And none is left out.
				column.state("State", { open: "Open" }),
				// @ts-expect-error Words are text, not a number.
				column.title("Title", (title) => title.length),
				// @ts-expect-error A column starts up or down.
				column.title("Title", { sorts: "dwon" }),
			]),
			// @ts-expect-error The page does not know this message.
			Table(h, TASKS, { label: "Tasks", ticked: (all) => h.button.on("click", Other.Dropped({ ids: all.map(({ id }) => id) })) }, (column) => [
				column.title("Title"),
			]),
			Table(h, TASKS, { label: "Tasks", ticked: (all) => h.button.on("click", Message.Chose({ ids: all.map(({ id }) => id) })) }, (column) => [
				column.title("Title"),
				column.due("Due", (due) => due.toDateString(), { none: "Any day" }),
				column.state("State", { late: "Late", open: "Open" }),
				column.done("Done", { false: "No", true: "Yes" }),
				TASKS.length > 9 && column("Length", ({ title }) => title.length),
			]),
			Table(h, JOBS, { label: "Jobs" }, (column) => ["ms"].map((name) => column(name, ({ ms }) => ms))),
		),
});
