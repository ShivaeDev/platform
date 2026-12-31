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
			Table(h, TASKS, {}, (columns) => [columns.title("Title")]),
			// @ts-expect-error Rows without an id need one.
			Table(h, JOBS, { label: "Jobs" }, () => []),
			Table(h, TASKS, { label: "Tasks" }, (columns) => [
				// @ts-expect-error The rows have no such field.
				columns.titel("Title"),
				// @ts-expect-error A moment needs words.
				columns.due("Due"),
				// @ts-expect-error So does each value of a union.
				columns.state("State"),
				// @ts-expect-error And none is left out.
				columns.state("State", { open: "Open" }),
				// @ts-expect-error Words are text, not a number.
				columns.title("Title", (title) => title.length),
				// @ts-expect-error A column starts up or down.
				columns.title("Title", { sorted: "dwon" }),
			]),
			// @ts-expect-error The page does not know this message.
			Table(h, TASKS, { label: "Tasks", onChoose: (ids) => Other.Dropped({ ids }) }, (columns) => [columns.title("Title")]),
			Table(h, TASKS, { label: "Tasks", onChoose: (ids) => Message.Chose({ ids }) }, (columns, own) => [
				columns.title("Title"),
				columns.due("Due", (due) => due.toDateString(), { none: "Any day" }),
				columns.state("State", { late: "Late", open: "Open" }),
				columns.done("Done", { false: "No", true: "Yes" }),
				TASKS.length > 9 && own("Length", ({ title }) => title.length),
			]),
			Table(h, JOBS, { id: ({ name }) => name, label: "Jobs" }, (_, own) => ["ms"].map((name) => own(name, ({ ms }) => ms))),
		),
});
