# @shivaedev/table

Tables for an app on [Effect UI](https://effect.website). A person sorts by pressing a heading, searches, filters and ticks rows, and on a phone each row can look different. The table takes its colors from your page and needs nothing but Effect.

```ts
import { Table } from "@shivaedev/table/Table.ts";

Table(h, runs, { label: "Runs" }, (columns, own) => [
	columns.name("Run"),
	columns.startedAt("Started", (at) => at.toLocaleString()),
	columns.state("State", { failed: "Failed", passed: "Passed" }),
	columns.seconds("Time", (seconds) => `${seconds} s`),
	own(
		"Per test",
		(run) => run.seconds / run.tests,
		(seconds) => `${seconds.toFixed(1)} s`,
	),
]);
```

The rows are your own data as it is. `columns` has one function for each field of a row: first the heading, then how the value reads. A column sorts by its value and not by its words, so `startedAt` sorts by time. Numbers stand on the right. When the rows change, the table shows the new ones in the order the person chose.

`label` is the name of the table to a screen reader, and tells it apart from other tables on the page.

## Say how a value reads

| The value                    | Write                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| Text or a number as it is    | `columns.name("Run")`                                                                      |
| Anything in other words      | ``columns.seconds("Time", (seconds) => `${seconds} s`)``                                   |
| A union or a yes or no       | `columns.state("State", { failed: "Failed", passed: "Passed" })`, a word for each          |
| A link, a badge or a drawing | ``columns.name("Run", (name, run) => h.a.attr("href", `/runs/${run.id}`).children(name))`` |
| Something you work out       | `own("Per test", (run) => run.seconds / run.tests)`                                        |
| A button                     | `own("Actions", (run) => h.button.…, { headed: false })`, whose heading is only heard      |

A value that is `null` or `undefined` shows a dash and stays at the end, whichever way the table is sorted. `{ none: "Not yet" }` after the words says something else.

Columns are a list, so a condition or your own data can decide about them: `isAdmin && columns.owner("Owner")`, or `...days.map((day) => own(day, (person) => person.steps[day]))`.

## Let people find rows

```ts
Table(h, runs, { label: "Runs", search: true, showFirst: 10 }, (columns) => [
	columns.name("Run"),
	columns.startedAt("Started", (at) => at.toLocaleString(), { sorted: "down" }),
	columns.state("State", { failed: "Failed", passed: "Passed" }, { filters: true }),
]);
```

`search` finds text in every column. `filters` offers each value of that column to pick from. `sorted` is the order at the start, and `sorts: false` keeps a column from being sorted. `showFirst` shows that many rows and a button for the others. `group: (run) => run.branch` puts rows under a heading of their own.

**The table only knows the rows you give it.** When your server sends one page at a time, a person would sort and search that page alone, so leave `search` out and set `sorts: false` there.

## Choose rows

```ts
Table(h, runs, { chosen, label: "Runs", onChoose: (ids) => Message.Chose({ ids }) }, (columns) => [columns.name("Run")]);
```

Your page keeps the ids of the ticked rows and gives them back as `chosen`. The box in the heading ticks the rows that match the search and the filters, and no others. A row that is gone is left out of the next `ids`.

## Fit a phone

A wide table scrolls sideways. `{ phone: false }` leaves a column out on a narrow screen, and `{ wraps: true }` lets a long text take several lines. Or give each row its own look there:

```ts
Table(h, runs, { label: "Runs", onPhone: (run) => [h.b(run.name), h.p(`${run.seconds} s`)] }, (columns) => [
	columns.name("Run"),
	columns.seconds("Time"),
]);
```

The space around the table decides, not the screen, so a table in a narrow column looks like on a phone too.

## Rows without an id

A row is known by its `id`. For rows without one, say what tells them apart, or the table doesn't compile: `` id: (test) => `${test.suite}/${test.name}` ``. `(_, place) => place` does for rows that never change.

`empty` is what stands there when there are no rows, and `highlighted: (run) => run.id === current` marks a row.

## Set it up

```sh
pnpm add @shivaedev/table effect
```

```css
@import "@shivaedev/table/table.css";
```

Lines and quiet text use `--border` and `--muted-foreground` where your page has them, and lists use `--popover`. The page is dark where its `color-scheme` is dark. A class on the table changes the look around it: `Table(…).class("rounded-xl border")`.
