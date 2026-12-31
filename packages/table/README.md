# @shivaedev/table

Tables for an app on [Effect UI](https://effect.website). A person sorts by pressing a heading, searches, filters and ticks rows. Where the columns don't fit, such as on a phone, each row becomes a short list by itself. The table takes its colors from your page and needs nothing but Effect.

```ts
import { Table } from "@shivaedev/table/Table.ts";

Table(h, runs, { label: "Runs" }, (column) => [
	column.name("Run"),
	column.startedAt("Started", (at) => at.toLocaleDateString()),
	column.state("State", { failed: "Failed", passed: "Passed" }),
	column.seconds("Time", (seconds) => `${seconds} s`),
	column(
		"Per test",
		(run) => run.seconds / run.tests,
		(seconds) => `${seconds.toFixed(1)} s`,
	),
]);
```

The rows are your own data as it is. `column.state` is a column for the field `state`: first the heading, then how the value reads. `column(…)` is one that you work out. A column sorts by its value and not by how you write it, so `startedAt` sorts by time. A union sorts by its words. Numbers stand on the right. When the rows change, the table shows the new ones in the order the person chose.

`label` is the name of the table to a screen reader. The table also remembers the person's order and search by it, so two tables in one view need different labels. Give a `key` too where they have the same one or where a label changes: `{ key: "names", label: `${runs.length} runs` }`.

## Say how a value reads

| The value                    | Write                                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| Text or a number as it is    | `column.name("Run")`                                                                         |
| Anything in other words      | ``column.seconds("Time", (seconds) => `${seconds} s`)``                                      |
| A union or a yes or no       | `column.state("State", { failed: "Failed", passed: "Passed" })`, a word for each             |
| One of several cases         | `column("Result", (run) => run.result._tag, { Failed: "Failed", Passed: "Passed" })`         |
| A list of texts              | `column.tags("Tags")`, joined with commas                                                    |
| A link, a badge or a drawing | ``column.name("Run", (name, run) => h.a.attr("href", `/runs/${run.id}`).children(name))``    |
| Something you work out       | `column("Per test", (run) => run.seconds / run.tests)`                                       |
| A quiet second line          | `column.name("Run", (name, run) => [name, h.small(run.branch)])`                             |
| A button                     | `column("Actions", (run) => h.button.…, { heading: "hidden" })`, whose heading is only heard |

Put first what a row is called. Give a column the number or the date itself and not the object that holds it, or it can't be sorted: `(run) => run.latest?.seconds`. A `Date`, and Effect's `DateTime` and `Duration`, sort as they are.

A value that is missing, empty or not a number shows a dash (–) and stays at the end, whichever way the table is sorted. `{ none: "Not yet" }` after the words says something else. Your words are never asked about a missing value.

Columns are a list, so a condition or your own data can decide about them: `isAdmin && column.owner("Owner")`, or `...days.map((day) => column(day, (person) => person.steps[day]))`.

## Let people find rows

```ts
Table(h, runs, { label: "Runs", search: true, showFirst: 10 }, (column) => [
	column.name("Run"),
	column.startedAt("Started", (at) => at.toLocaleDateString(), { sorts: "down" }),
	column.state("State", { failed: "Failed", passed: "Passed" }, { filters: true }),
]);
```

`search` finds what a person reads in any column, and `filters` offers what that column says to pick from, for a list of texts each one of them. `sorts: "down"` or `"up"` on one column is the order at the start, and where several columns have it, the next one decides between equal rows. A third press on a heading brings back the order you gave. `showFirst` shows that many rows and a button for the others. `group: (run) => run.branch` puts rows under a heading of their own.

**The table only knows the rows you give it.** When your server sends one page at a time, a person would sort and search that page alone, so leave `search` out and give the whole table `sorts: false`: `{ label: "Runs", sorts: false }`.

## Let people choose rows

```ts
Table(
	h,
	runs,
	{
		label: "Runs",
		ticked: (chosen) =>
			h.button
				.attr("type", "button")
				.on("click", Message.Deleted({ ids: chosen.map((run) => run.id) }))
				.children(`Delete ${chosen.length}`),
	},
	(column) => [column.name("Run")],
);
```

`ticked` puts a box before each row, and what it returns stands under the table while at least one is ticked. It gets the ticked rows themselves, as they are now, so a row that is gone is never among them. The table keeps the ticks: your page needs no field and no message for them. The box in the heading ticks the rows that match the search and the filters, and no others. When a search hides ticked rows, the table says how many.

The rows need an `id` for this, a number or a text. Without `ticked` they need none.

## Choose what stands out

`empty` is what stands there when there are no rows. A row with something in it that has `aria-current` is marked: `(name, run) => h.b.attr("aria-current", run.id === current ? "true" : undefined).children(name)`.

## Set it up

```sh
pnpm add @shivaedev/table effect
```

```css
@import "@shivaedev/table/table.css";
```

Lines and quiet text use `--border` and `--muted-foreground` where your page has them, the table stands on `--card` and lists on `--popover`. The page is dark where its `color-scheme` is dark. A class on the table changes the look around it: `Table(…).class("rounded-xl border")`.
