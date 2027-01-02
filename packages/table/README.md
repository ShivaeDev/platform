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

The rows are your own data as it is. `column.state` is a column for the field `state`: first the heading, then how the value reads. `column(…)` is one that you work out. A column sorts by its value and not by how you write it, so `startedAt` sorts by time. A union sorts by its words.

`label` is the name of the table to a screen reader. The table also remembers the person's order and search by it, so two tables in one view need different labels. Give a `key` too where they have the same one or where a label changes: `{ key: "names", label: `${runs.length} runs` }`.

## Say how a value reads

| The value                    | Write                                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| One of several cases         | `column("Result", (run) => run.result._tag, { Failed: "Failed", Passed: "Passed" })`         |
| A list of texts              | `column.tags("Tags")`, joined with commas                                                    |
| A link, a badge or a drawing | ``column.name("Run", (name, run) => h.a.attr("href", `/runs/${run.id}`).children(name))``    |
| A quiet second line          | `column.name("Run", (name, run) => [name, h.small(run.branch)])`                             |
| A button                     | `column("Actions", (run) => h.button.…, { heading: "hidden" })`, whose heading is only heard |

Put first what a row is called. Give a column the number or the date itself and not the object that holds it, or it can't be sorted: `(run) => run.latest?.seconds`.

Your words are never asked about a value that is missing. It shows a dash (–) and stays at the end, and `{ none: "Not yet" }` after the words says something else.

Columns are a list, so a condition or your own data can decide about them: `isAdmin && column.owner("Owner")`, or `...days.map((day) => column(day, (person) => person.steps[day]))`.

## Let people find rows

```ts
Table(h, runs, { label: "Runs", search: true, showFirst: 10 }, (column) => [
	column.name("Run"),
	column.startedAt("Started", (at) => at.toLocaleDateString(), { sorts: "down" }),
	column.state("State", { failed: "Failed", passed: "Passed" }, { filters: true }),
]);
```

`search` finds what a person reads in any column, and `filters` offers the words of that column to pick from. `sorts: "down"` or `"up"` is the order at the start, and where several columns have it, the next one decides between equal rows. `group: (run) => run.branch` puts rows under a heading of their own.

**The table only knows the rows you give it.** When your server sends one page at a time, a person would sort and search that page alone, so leave `search` out and give the whole table `sorts: false`: `{ label: "Runs", sorts: false }`.

## Let people take the rows along

`downloads: true` puts a button above the table that saves its rows for Excel, as they are searched and sorted: `Table(h, runs, { downloads: true, label: "Runs" }, …)`. A number stays a number there, with your words around it as its format. The file holds the rows you gave the table, and no others. [Lists from Excel](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/spreadsheets.md) shows how the same rows come back in.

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

`ticked` puts a box before each row, and what it returns stands under the table while at least one is ticked. It gets the ticked rows themselves, as they are now, so a row that is gone is never among them. The table keeps the ticks: your page needs no field and no message for them. The box in the heading ticks only the rows that match the search and the filters.

## Mark a row

A row with something in it that has `aria-current` is marked: `(name, run) => h.b.attr("aria-current", run.id === current ? "true" : undefined).children(name)`.

## Set it up

```css
@import "@shivaedev/table/table.css";
```

Lines and quiet text use `--border` and `--muted-foreground` where your page has them, the table stands on `--card` and lists on `--popover`. It is dark where the page's `color-scheme` is dark, so a class such as `.dark` alone does not change it.
