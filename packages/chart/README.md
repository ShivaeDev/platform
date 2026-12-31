# @shivaedev/chart

Lines, areas and bars for an app on [Effect UI](https://effect.website). A person reads each value with the mouse, a finger, the keyboard or a screen reader. The charts fit their space, take their colors from your page, and need nothing but Effect.

```ts
import { Chart } from "@shivaedev/chart/Chart.ts";

Chart(h, runs, { label: "How long the build took", x: (run) => run.day }, ({ line }) => [line.duration("Duration")]);
```

The rows are your own data as it is. `label` is the name of the chart to a screen reader, and `x` says what a row is called. The last argument says what is drawn: `line.duration("Duration")` draws the field `duration` of each row, and "Duration" is its name in the legend, beside the pointer and aloud.

What no field holds, you work out:

```ts
line("Coverage", (run) => (run.linesHit / run.lines) * 100);
```

## Pick what to draw

| You want to show                    | Write                                         |
| ----------------------------------- | --------------------------------------------- |
| How something changes               | `line`                                        |
| The same, with its size filled in   | `area`, which starts at zero                  |
| How amounts compare                 | `bar`, which starts at zero                   |
| Every measurement alone             | `dots`                                        |
| What is usual or wanted             | `band("Usual", (day) => [day.low, day.high])` |
| A goal                              | `line("Goal", () => 80, { dashed: true })`    |
| Values that hold until the next one | `line.level("Level", { step: true })`         |
| What ran when                       | `bar("Ran", (job) => [job.began, job.ended])` |
| The rough shape beside a number     | `Sparkline(h, values)`                        |

One chart may mix them. A condition can leave one out, and data can make them:

```ts
Chart(h, weeks, { label: "Weight lifted", x: (week) => week.name }, ({ bar, line }) => [
	...lifts.map(({ color, id, name }) => bar(name, (week) => week.kilos[id], { color })),
	goal !== null && line("Goal", () => goal, { dashed: true }),
]);
```

The bars of a row stand side by side. **To stack them, give each both ends,** so that one begins where the other ends:

```ts
({ bar }) => [bar.protein("Protein"), bar("Fat", (day) => [day.protein, day.protein + day.fat])];
```

From two on there is a legend, and a press on a name puts that one away or brings it back.

To split the rows between two lines, leave out the ones that belong to the other. `false`, `null` and `undefined` all mean that a row has no value:

```ts
Chart(h, runs, { label: "Build time", x: (run) => run.day }, ({ line }) => [
	line("Main", (run) => run.branch === "main" && run.duration),
	line("Pull requests", (run) => run.branch !== "main" && run.duration),
]);
```

**A row without a value stays empty and is never drawn as zero.** It reads as "no value", and a dotted line leads across it.

**The day that is not over yet looks like a drop.** Say which row still grows, with `line.steps("Steps", { unfinished: (day) => day.date === today })`. It is drawn hollow, no line leads down to it, and it reads as `2,100 so far`.

## Say how a value reads

Numbers read as `1,250` or `0.004`. Give `words` for a unit: ``words: (weight) => `${weight} kg` ``. All marks of a chart share one axis, so they share one unit. A `Duration` needs none: it reads as `3m 12s`, and its axis has the steps of a clock. If your rows hold milliseconds, draw `(run) => Duration.millis(run.ms)`. Your own `words` get milliseconds then.

## Choose the axis

- `zero: false` lets the axis of lines and dots leave out zero, for small changes of a large number.
- `at: (run) => run.startedAt` puts rows as far apart as they really are, and in that order. It takes a `Date`, a `DateTime`, a `Duration` or a number. Without it they are equally far apart, in your order.
- `sideways: true` lays bars on their side, for long names. The chart grows with its rows.
- Keep what `x` returns short. Only as many names as have room stand below the chart, and the others appear when a person points at their row.

A bar with two ends reaches from the one to the other, such as on the timeline of a run:

```ts
Chart(h, jobs, { label: "Jobs of the run", sideways: true, x: (job) => job.name }, ({ bar }) => [
	bar("Waited", (job) => [Duration.zero, job.waited]),
	bar("Ran", (job) => [job.waited, Duration.sum(job.waited, job.ran)]),
]);
```

## Say more about a row, or lead on from it

```ts
Chart(
	h,
	runs,
	{
		details: (run) => `by ${run.author}`,
		href: (run) => `/runs/${run.id}`,
		label: `The last ${runs.length} runs`,
		x: (run) => run.day,
	},
	({ line }) => [line.duration("Duration")],
);
```

`details` stand below the values of the marked row and are read aloud with them. An array gives each its own line. A component of your own among them is seen and not heard. `href` makes the row a real link. A finger first brings up the values, and a tap on them follows the link. `onPick: (run) => Message.Picked({ id: run.id })` tells your page, on a click, a tap or an arrow key, and `picked: (run) => run.id === picked` keeps that row marked.

**Two charts with the same label on one page need a `key` each,** or the page does not show. A list of charts usually has a name to put into the label instead.

## Draw one chart on several pages

A chart that you use twice is a function that takes `h`:

```ts
import type { Html } from "effect/ui/html";

export function durations<M>(h: Html.H<M>, runs: readonly Run[]) {
	return Chart(h, runs, { label: "How long the build took", x: (run) => run.day }, ({ line }) => [line.duration("Duration")]);
}
```

## Put a small shape beside a number

```ts
import { Sparkline } from "@shivaedev/chart/Sparkline.ts";

h.p(
	"Coverage ",
	Sparkline(
		h,
		runs.map((run) => run.coverage),
	),
	" 94%",
);
```

It has no axis and says nothing to a screen reader, so write the number beside it.

## Set it up

```sh
pnpm add @shivaedev/chart effect
```

```css
@import "@shivaedev/chart/chart.css";
```

Each one drawn takes the next of eight colors, made for light, dark and every kind of color blindness. Set `--chart-1` to `--chart-5` for your own first five, as shadcn does, or give one a `color`. Text and lines use `--muted-foreground`, `--border`, `--popover` and `--card` where your page has them. The page is dark where its `color-scheme` is dark.

A chart is as wide as its place and 16 `rem` high, with its names and its legend. A class or a style on it changes that: `Chart(…).class("h-36")`.

## Test it

The plot is a slider with the name of the chart, and what it says about the marked row is its `aria-valuetext`, such as `Tue: 9 s`. The arrow keys, Home and End move the mark, and Escape takes it away.
